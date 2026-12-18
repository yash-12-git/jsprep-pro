import {
  getDocs,
  orderBy,
  limit,
  startAfter,
  query,
  type CollectionReference,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import type { Track } from "./tracks";

// Page the existing date index so sparse tracks are not crowded out by newer
// activity on another track. Unclassified history remains in overall views.
export async function recentDocs(
  ref: CollectionReference,
  field: string,
  count: number,
  track?: Track,
) {
  const docs: QueryDocumentSnapshot[] = [];
  const size = track ? Math.max(8, count) : count;
  let cursor: QueryDocumentSnapshot | undefined;
  while (docs.length < count) {
    const page = await getDocs(
      query(
        ref,
        orderBy(field, "desc"),
        ...(cursor ? [startAfter(cursor)] : []),
        limit(size),
      ),
    );
    docs.push(...page.docs.filter((d) => !track || d.data().track === track));
    if (page.size < size) break;
    cursor = page.docs[page.size - 1];
  }
  return docs.slice(0, count);
}
