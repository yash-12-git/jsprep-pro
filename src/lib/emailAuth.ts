import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail,
} from "firebase/auth";
import { auth } from "./firebase";
import { track } from "./analytics";
import { claimInviteCode } from "./rewardsClient";

export type EmailMode = "login" | "register" | "reset";
const resetNotice = "If this address has an account, check your inbox and spam folder for a reset link.";

export async function emailAuth(mode: EmailMode, address: string, password: string) {
  const email = address.trim();
  const method = "email";
  if (mode !== "reset") track("sign_in_started", { method });
  try {
    if (mode === "reset") {
      await sendPasswordResetEmail(auth, email);
      return resetNotice;
    }
    if (mode === "register") {
      await createUserWithEmailAndPassword(auth, email, password);
      track("sign_up", { method });
      await claimInviteCode().catch(() => {});
    } else {
      await signInWithEmailAndPassword(auth, email, password);
      track("login", { method });
    }
    return null;
  } catch (error) {
    const raw = (error as { code?: unknown } | null)?.code;
    const code = typeof raw === "string" && /^auth\/[a-z0-9-]+$/.test(raw) ? raw : "unknown";
    if (mode !== "reset") track("sign_in_failed", { method, code });
    switch (code) {
      case "auth/invalid-email": return "Enter a valid email address.";
      case "auth/password-does-not-meet-requirements":
      case "auth/weak-password": return "Try a longer password with uppercase and lowercase letters, numbers and symbols.";
      case "auth/too-many-requests": return "Too many attempts. Please try again later.";
      case "auth/network-request-failed": return "Check your connection and try again.";
      case "auth/operation-not-allowed": return "Email sign-in is unavailable. Try Google in your browser.";
      case "auth/user-not-found": if (mode === "reset") return resetNotice;
    }
    return mode === "register" ? "Could not create this account. Try signing in or resetting your password."
      : mode === "reset" ? "Could not send the reset email. Please try again later."
      : "Could not sign in. Check your details, reset your password or try Google.";
  }
}
