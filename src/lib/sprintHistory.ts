import { recentDocs } from "./trackHistory";
import type { Track } from "./tracks";
/**
 * Saved sprint results. A sprint finished while signed out is held in the
 * browser, then moved to the account the next time that browser signs in.
 */

import { collection, doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { forget, remember } from "@/lib/sessionCache";

export interface SavedSprint {
  track?: Track;
  score: number;
  maxScore: number;
  accuracy: number;
  timeUsedSecs: number;
  questionCount: number;
  /** Questions answered, not skipped. Missing on sprints saved before Nov 2026. */
  attempted?: number;
  strengths: string[];
  weakAreas: string[];
  completedAt: string;
}

/**
 * A sprint where nothing was answered (time ran out, or every question was
 * skipped). These used to be saved as 0% results. Older ones have no
 * `attempted` field, but an answered sprint always lands at least one
 * category in strengths or weak areas unless it scored points.
 */
export function isEmptySprint(s: SavedSprint) {
  if (typeof s.attempted === "number") return s.attempted === 0;
  return (
    s.score === 0 &&
    s.accuracy === 0 &&
    !s.strengths?.length &&
    !s.weakAreas?.length
  );
}

const PENDING_KEY = "jsprep-pending-sprint";

export async function saveSprint(uid: string, sprint: SavedSprint) {
  const id = `${uid}_${new Date(sprint.completedAt).getTime()}`;
  await setDoc(doc(db, "users", uid, "sprints", id), sprint);
  forget(`sprints:${uid}:`);
}

export function holdSprintForSignIn(sprint: SavedSprint) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(sprint));
  } catch {
    // Browser storage is unavailable, so this result just won't carry over.
  }
}

export async function savePendingSprint(uid: string) {
  try {
    const held = localStorage.getItem(PENDING_KEY);
    if (!held) return;
    await saveSprint(uid, JSON.parse(held) as SavedSprint);
    localStorage.removeItem(PENDING_KEY);
  } catch (err) {
    console.error("[sprintHistory] could not save held sprint", err);
  }
}

/** The latest sprints where something was answered, newest first. */
export function getRecentSprints(
  uid: string,
  count: number,
  track?: Track,
): Promise<SavedSprint[]> {
  return remember(`sprints:${uid}:${track ?? "all"}:${count}`, () =>
    readRecentSprints(uid, count, track),
  );
}

async function readRecentSprints(
  uid: string,
  count: number,
  track?: Track,
): Promise<SavedSprint[]> {
  // Read extra so empty sprints saved by older versions don't crowd out real ones.
  const docs = await recentDocs(
    collection(db, "users", uid, "sprints"),
    "completedAt",
    count * 3,
    track,
  );
  return docs
    .map((d) => d.data() as SavedSprint)
    .filter((s) => !isEmptySprint(s))
    .slice(0, count);
}

export async function getLatestSprint(
  uid: string,
  track?: Track,
): Promise<SavedSprint | null> {
  const [latest] = await getRecentSprints(uid, 1, track);
  return latest ?? null;
}
