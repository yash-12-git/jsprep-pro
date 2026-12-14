/**
 * scripts/polyfill/export-polyfills.mjs
 *
 * Read-only: dumps every polyfill question (published only; the rules forbid reading drafts) from Firestore to
 * scripts/polyfill/live-polyfills.json so they can be validated offline.
 * Uses getDocsFromServer so an unreachable backend fails loudly instead of
 * returning an empty result.
 *
 *   yarn node scripts/polyfill/export-polyfills.mjs
 */
import { writeFileSync } from "node:fs";
import { initializeApp } from "firebase/app";
import {
  collection, getDocsFromServer, getFirestore, query, terminate, where,
} from "firebase/firestore";

process.loadEnvFile(new URL("../../.env.local", import.meta.url));
const app = initializeApp({
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
});
const db = getFirestore(app);
const snap = await getDocsFromServer(
  query(collection(db, "questions"), where("type", "==", "polyfill"), where("status", "==", "published")),
);
const docs = snap.docs
  .map((d) => {
    const { embedding, ...rest } = d.data();
    return { id: d.id, ...rest };
  })
  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
writeFileSync(new URL("./live-polyfills.json", import.meta.url), JSON.stringify(docs, null, 2));
console.log(`${docs.length} polyfill docs (${docs.filter((d) => d.status === "published").length} published)`);
await terminate(db);
process.exit(0);
