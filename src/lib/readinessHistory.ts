import { recentDocs } from "./trackHistory";
import type { Track } from "./tracks";
/**
 * Readiness scores from each generated study plan, kept so the dashboard can
 * show the latest score and how it moved. Stored under users/{uid}/readiness,
 * not on the user doc, because user docs are readable by any signed-in user.
 */

import { collection, doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { forget, remember } from "@/lib/sessionCache";

export interface ReadinessSnapshot {
  track?: Track;
  score: number;
  label: string;
  weakSpots: string[];
  createdAt: string;
}

export async function saveReadiness(uid: string, snapshot: ReadinessSnapshot) {
  const id = [snapshot.track, new Date(snapshot.createdAt).getTime()].join("_");
  await setDoc(doc(db, "users", uid, "readiness", id), snapshot);
  forget(`readiness:${uid}:`);
}

/** Newest first. */
export function getRecentReadiness(
  uid: string,
  count: number,
  track?: Track,
): Promise<ReadinessSnapshot[]> {
  return remember(`readiness:${uid}:${track ?? "all"}:${count}`, async () => {
    const docs = await recentDocs(
      collection(db, "users", uid, "readiness"),
      "createdAt",
      count,
      track,
    );
    return docs.map((d) => d.data() as ReadinessSnapshot);
  });
}
