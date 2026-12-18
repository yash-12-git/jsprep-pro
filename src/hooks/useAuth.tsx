"use client";
import { savePendingSprint } from "@/lib/sprintHistory";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import {
  User,
  getAdditionalUserInfo,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";
import { identify, track } from "@/lib/analytics";
import { useTrack } from "@/contexts/TrackContext";
import { claimInviteCode, rememberInviteCode } from "@/lib/rewardsClient";
import { getUserProgressAndStreak, UserProgress } from "@/lib/userProgress";
import { promoProEnd, type PromoFields } from "@/lib/promoPro";

export type SignInError = "popup-blocked" | "network" | "other";

// The user closed the popup or clicked twice: nothing went wrong.
const CLOSED_BY_USER = new Set([
  "auth/popup-closed-by-user",
  "auth/cancelled-popup-request",
  "auth/user-cancelled",
]);

interface AuthContextType {
  user: User | null;
  progress: UserProgress | null;
  loading: boolean;
  signInWithGoogle: () => Promise<SignInError | null>;
  logout: () => Promise<void>;
  refreshProgress: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

function applyExpiryCheck(p: UserProgress): UserProgress {
  // Free Pro earned through feedback or referrals counts as Pro until it ends.
  if (p.promoProUntil && new Date(p.promoProUntil) > new Date()) {
    return { ...p, isPro: true };
  }
  // If Pro has a set expiry date and it's in the past, downgrade client-side
  if (p.isPro && p.proExpiresAt) {
    const expired = new Date(p.proExpiresAt) < new Date();
    if (expired) return { ...p, isPro: false };
  }
  return p;
}

/** Earned Pro, written only by the server. Missing or unreadable means none. */
async function loadPromo(uid: string): Promise<PromoFields | undefined> {
  try {
    const snap = await getDoc(doc(db, "entitlements", uid));
    return snap.data() as PromoFields | undefined;
  } catch {
    return undefined;
  }
}

async function loadFullProgress(uid: string): Promise<UserProgress> {
  const [p, promo] = await Promise.all([getUserProgressAndStreak(uid), loadPromo(uid)]);
  const end = promoProEnd(promo, p);
  return applyExpiryCheck({ ...p, promoProUntil: end ? new Date(end).toISOString() : null });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadProgress(u: User) {
    try {
      setProgress(await loadFullProgress(u.uid));
    } catch (err) {
      console.error("[useAuth] loadProgress failed — retrying once", err);
      // Retry once after 1.5s (covers transient Firestore network blip)
      try {
        await new Promise((r) => setTimeout(r, 1500));
        setProgress(await loadFullProgress(u.uid));
      } catch (retryErr) {
        console.error("[useAuth] loadProgress retry failed", retryErr);
        // Fall through with progress = null rather than staying in loading state
      }
    }
  }

  useEffect(() => {
    // An invite link (?ref=CODE) can land on any page.
    rememberInviteCode();
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        await loadProgress(u);
        void savePendingSprint(u.uid);
      }
      else setProgress(null);
      setLoading(false);
    });
    return unsub;
  }, []);

  // Every event from here on carries who the visitor is.
  const { track: activeTrack } = useTrack();
  useEffect(() => {
    if (loading) return;
    identify(user?.uid ?? null, {
      signed_in: !!user,
      is_pro: user ? !!progress?.isPro : undefined,
      track: activeTrack,
    });
  }, [loading, user, progress?.isPro, activeTrack]);

  async function signInWithGoogle(): Promise<SignInError | null> {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const isNew = getAdditionalUserInfo(result)?.isNewUser ?? false;
      track(isNew ? "sign_up" : "login", { method: "google" });
      if (isNew) claimInviteCode();
      return null;
    } catch (err) {
      // Every failure used to vanish into the console, so a blocked popup
      // looked like a dead button. Report it and let the page say why.
      const code = (err as { code?: string })?.code ?? "unknown";
      if (CLOSED_BY_USER.has(code)) return null;
      track("sign_in_failed", { method: "google", code });
      return code === "auth/popup-blocked"
        ? "popup-blocked"
        : code === "auth/network-request-failed"
          ? "network"
          : "other";
    }
  }

  async function logout() {
    await signOut(auth);
  }

  async function refreshProgress() {
    if (user) {
      setProgress(await loadFullProgress(user.uid));
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        progress,
        loading,
        signInWithGoogle,
        logout,
        refreshProgress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
