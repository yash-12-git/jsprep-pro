import { getAdditionalUserInfo, signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "./firebase";
import { track } from "./analytics";
import { claimInviteCode } from "./rewardsClient";

export type SignInError = "cancelled" | "popup-blocked" | "network" | "storage" | "other";

const outcomes: Record<string, SignInError> = {
  "auth/popup-closed-by-user": "cancelled",
  "auth/cancelled-popup-request": "cancelled",
  "auth/user-cancelled": "cancelled",
  "auth/popup-blocked": "popup-blocked",
  "auth/network-request-failed": "network",
  "auth/web-storage-unsupported": "storage",
  "auth/operation-not-supported-in-this-environment": "storage",
};

// Open the popup in the click handler's task, before any asynchronous work.
export async function signInWithGoogle(): Promise<SignInError | null> {
  const method = "google";
  track("sign_in_started", { method });
  let result;
  try {
    result = await signInWithPopup(auth, googleProvider);
  } catch (error) {
    const raw = (error as { code?: unknown } | null)?.code;
    // Never send exception messages, URLs or account details.
    const code = typeof raw === "string" && /^auth\/[a-z0-9-]+$/.test(raw) ? raw : "unknown";
    const outcome = outcomes[code] ?? "other";
    track(outcome === "cancelled" ? "sign_in_cancelled" : "sign_in_failed", { method, code });
    return outcome;
  }

  const isNew = getAdditionalUserInfo(result)?.isNewUser ?? false;
  track(isNew ? "sign_up" : "login", { method });
  if (isNew) await claimInviteCode().catch(() => {});
  return null;
}
