import { recentDocs } from "./trackHistory";
import type { Track } from "./tracks";
/**
 * Saved mock interviews. Each finished interview stores its config, the
 * transcript and the AI scorecard under users/{uid}/interviews.
 */

import {
  addDoc,
  collection,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { forget, remember } from "@/lib/sessionCache";
import type { SetupConfig } from "@/lib/mockInterviewOptions";
import type {
  Message,
  ScoreBreakdown,
} from "@/app/mock-interview/MockInterviewClient";

export interface SavedInterview {
  track?: Track;
  id: string;
  config: SetupConfig;
  messages: Message[];
  scorecard: ScoreBreakdown;
  duration: number;
  /** ISO string; empty while the server timestamp is still pending. */
  createdAt: string;
}

/**
 * Until 7 Nov 2026 a scorecard with missing scores was saved with every score
 * as 0. Those aren't results, so they are shown as unscored and left out of
 * the study plan and the dashboard.
 */
export function isUnscored(card: ScoreBreakdown) {
  return [
    card.overall,
    card.concepts,
    card.problemSolving,
    card.communication,
    card.depth,
  ].every((s) => !s);
}

export async function saveInterview(
  uid: string,
  interview: Omit<SavedInterview, "id" | "createdAt">,
) {
  const ref = await addDoc(collection(db, "users", uid, "interviews"), {
    ...interview,
    createdAt: serverTimestamp(),
  });
  forget(`interviews:${uid}:`);
  return ref;
}

export function getRecentInterviews(
  uid: string,
  count: number,
  track?: Track,
): Promise<SavedInterview[]> {
  return remember(`interviews:${uid}:${track ?? "all"}:${count}`, () =>
    readRecentInterviews(uid, count, track),
  );
}

async function readRecentInterviews(
  uid: string,
  count: number,
  track?: Track,
): Promise<SavedInterview[]> {
  const docs = await recentDocs(
    collection(db, "users", uid, "interviews"),
    "createdAt",
    count,
    track,
  );
  return docs.map((d) => {
    const data = d.data();
    return {
      ...(data as Omit<SavedInterview, "id" | "createdAt">),
      id: d.id,
      createdAt:
        data.createdAt instanceof Timestamp
          ? data.createdAt.toDate().toISOString()
          : "",
    };
  });
}
