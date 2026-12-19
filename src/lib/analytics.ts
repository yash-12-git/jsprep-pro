// Funnel events. Each one goes to Google Analytics (for funnels and
// conversion) and to Clarity (so session recordings can be filtered by
// outcome). Both SDKs queue events until their scripts load.
//
// Never pass personal data (email, name, answer text) as a parameter.

type Params = Record<string, string | number | boolean | undefined>;

export type FunnelEvent =
  | "sign_in_started"
  | "sign_in_cancelled"
  | "profile_load_failed"
  | "auth_link_copied"
  | "practice_engaged"
  | "sign_up"
  | "login"
  | "sign_in_failed"
  | "in_app_browser_seen"
  | "link_click"
  | "button_click"
  | "question_opened"
  | "answer_revealed"
  | "track_switched"
  | "practice_answered"
  | "ai_evaluation_shown"
  | "sprint_started"
  | "sprint_empty"
  | "sprint_completed"
  | "study_plan_generated"
  | "mock_interview_started"
  | "mock_interview_completed"
  | "interview_logged"
  | "feedback_submitted"
  | "referral_shared"
  | "paywall_shown"
  | "begin_checkout"
  | "checkout_failed"
  | "purchase"
  | "subscription_cancelled";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    clarity?: ((...args: unknown[]) => void) & { q?: IArguments[] };
  }
}

export function track(event: FunnelEvent, params: Params = {}): void {
  if (typeof window === "undefined" || window.location?.hostname !== "jsprep.pro") return;
  try {
    // GA4 drops string parameters past 100 characters.
    const clean = Object.fromEntries(
      Object.entries(params)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, typeof v === "string" ? v.slice(0, 100) : v]),
    );
    // Before gtag.js loads, queue the call the way its stub does: gtag.js only
    // replays `arguments` objects, not plain arrays.
    const gtag =
      window.gtag ??
      function () {
        // eslint-disable-next-line prefer-rest-params
        (window.dataLayer ??= []).push(arguments);
      };
    gtag("event", event, clean);
  } catch {
    // One blocked provider must not suppress the other.
  }
  try {
    // A positive engagement signal for reports. Never discard short visits
    // or infer automation from geography. Count once per tab per UTC day.
    if (event === "practice_answered" || event === "sprint_completed") {
      const today = new Date().toISOString().slice(0, 10);
      const key = "jsprep:practice-engaged";
      if (window.sessionStorage.getItem(key) !== today) {
        window.sessionStorage.setItem(key, today);
        track("practice_engaged", { activity: event });
      }
    }
  } catch {
    // Without tab storage, retain the individual attempts.
  }
  try {
    // Same queue format as the Microsoft bootstrap in the root layout.
    window.clarity ??= function () {
      // eslint-disable-next-line prefer-rest-params
      (window.clarity!.q ??= []).push(arguments);
    };
    window.clarity("event", event);
    // Session filters remain useful even when a smart event is absent from the dashboard.
    if (["sign_in_started", "login", "sign_up", "sign_in_cancelled", "sign_in_failed", "in_app_browser_seen", "auth_link_copied"].includes(event)) {
      window.clarity("set", "auth_outcome", event);
      if (params.method === "email" || params.method === "google")
        window.clarity("set", "auth_method", params.method);
    }
  } catch {
    // Analytics must never break the page.
  }
}

/**
 * Tags every later event with who the visitor is, so reports can split
 * signed-in from anonymous, Pro from free, and one track from another.
 * The Firebase uid is a random id, not personal data; GA uses it to join a
 * person's sessions across devices.
 */
export function identify(
  uid: string | null,
  props: { signed_in: boolean; is_pro?: boolean; track?: string },
): void {
  if (typeof window === "undefined" || window.location?.hostname !== "jsprep.pro") return;
  try {
    const gtag =
      window.gtag ??
      function () {
        // eslint-disable-next-line prefer-rest-params
        (window.dataLayer ??= []).push(arguments);
      };
    // null (not undefined) is how gtag clears the id after a sign-out.
    gtag("set", { user_id: uid });
    gtag("set", "user_properties", {
      signed_in: props.signed_in ? "yes" : "no",
      plan: props.is_pro === undefined ? null : props.is_pro ? "pro" : "free",
      ...(props.track && { track: props.track }),
    });
  } catch {
    // Analytics must never break the page.
  }
}
