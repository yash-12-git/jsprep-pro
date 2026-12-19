const browsers: [RegExp, string][] = [
  [/LinkedInApp/i, "LinkedIn"],
  [/TikTok|BytedanceWebview|musical_ly|trill\//i, "TikTok"],
  [/\bTwitter\b|\bTwitterAndroid\b|\bTwitteriPhone\b|\bXApp\b|\bXAndroid\b|\bXforiPhone\b/i, "X"],
  [/\bGmail\b|com\.google\.android\.gm\b|\bGmailiOS\b/i, "Gmail"],
  [/\bGSA\/|GoogleApp\/|com\.google\.android\.googlequicksearchbox/i, "the Google app"],
  [/Instagram/i, "Instagram"],
  [/FBAN|FBAV|FB_IAB/i, "Facebook"],
  [/MicroMessenger/i, "WeChat"],
  [/Snapchat/i, "Snapchat"],
  [/\bLine\//i, "LINE"],
  [/;\s*wv\b/i, "this app"],
];

export function inAppBrowser(ua: string) {
  return browsers.find(([pattern]) => pattern.test(ua))?.[1] ?? null;
}

export function returnPath(next: string | null) {
  if (!next || !/^\/(?!\/)/.test(next) || next.includes("\\") || Array.from(next).some(c => c.charCodeAt(0) < 32)) return "/dashboard";
  const target = new URL(next, "https://jsprep.pro");
  return target.pathname === "/auth" || target.pathname.startsWith("//")
    ? "/dashboard" : target.pathname + target.search + target.hash;
}

export function handoffLink(href: string, saved: string | null) {
  const source = new URL(href);
  const result = new URL("/auth", source.origin);
  const next = source.searchParams.get("next");
  if (next) result.searchParams.set("next", returnPath(next));
  const direct = source.searchParams.get("ref");
  const code = direct && /^[a-z0-9]{8}$/i.test(direct) ? direct : saved;
  if (code && /^[a-z0-9]{8}$/i.test(code)) result.searchParams.set("ref", code);
  return result;
}
