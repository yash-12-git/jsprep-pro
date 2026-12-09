"use client";

/**
 * One listener for the whole site: every link and button click becomes a
 * `link_click` or `button_click` event, with where it was clicked and what it
 * said. That answers "what do people click on this page?" without adding a
 * track() call to each component.
 *
 * Outbound links are left to GA's enhanced measurement, which already logs
 * them. Add data-track="name" to an element to give it a stable label that
 * survives copy changes; data-no-track opts an element (and its children) out.
 */

import { useEffect } from "react";
import { track } from "@/lib/analytics";

const MAX = 60;

function label(el: HTMLElement): string {
  // innerText keeps line breaks, so a button with a title and a subtitle is
  // labelled by its title alone.
  const named =
    el.dataset.track ?? el.getAttribute("aria-label") ?? el.innerText.trim().split("\n")[0] ?? "";
  return named.replace(/\s+/g, " ").trim().slice(0, MAX);
}

// The part of the page the click came from: nav, footer, or the heading of
// the section it sits in.
function area(el: HTMLElement): string {
  if (el.closest("nav")) return "nav";
  if (el.closest("footer")) return "footer";
  const section = el.closest("section, article, aside, header");
  const heading = section?.querySelector<HTMLElement>("h1, h2, h3")?.innerText.split("\n")[0];
  return (heading ?? "page").replace(/\s+/g, " ").trim().slice(0, MAX);
}

export default function ClickTracker() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("a, button");
      if (!el || el.closest("[data-no-track]")) return;
      const text = label(el);
      // Account menus can show a name or an email; never send those.
      if (text.includes("@")) return;
      const from = window.location.pathname;

      if (el instanceof HTMLAnchorElement) {
        const url = new URL(el.href, window.location.href);
        if (url.origin !== window.location.origin) return;
        track("link_click", {
          to: url.pathname + url.hash,
          from,
          text,
          area: area(el),
        });
      } else {
        track("button_click", { text, from, area: area(el) });
      }
    }
    // Capture phase, so clicks still count when a handler stops propagation.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
