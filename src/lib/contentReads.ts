// Catalog queries are one-shot server reads. Firestore Lite uses HTTPS
// RunQuery instead of opening a gRPC Listen stream during static generation.
// Keep the query, cursor and collection in the same SDK. The full SDK still
// handles writes, progress, offline state and real-time listeners.
import { collection, getFirestore } from "firebase/firestore/lite";
import app from "@/lib/firebase";

export function contentCollection(name: "topics" | "questions" | "blog_posts") {
  return collection(getFirestore(app), name);
}

export {
  getDocs,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  type QueryConstraint,
  type QueryDocumentSnapshot,
  type DocumentData,
} from "firebase/firestore/lite";
