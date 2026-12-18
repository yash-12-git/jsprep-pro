/**
 * questions.lib.ts
 *
 * All Firestore reads/writes for the `questions` collection.
 * Pages never import from firebase directly — always go through here.
 *
 * Collection structure:
 *   questions/{questionId}         — Question document
 *   users/{uid}/progress/{qid}    — Per-user per-question progress
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  increment,
  writeBatch, runTransaction,
} from "firebase/firestore";
import {
  contentCollection, getDocs as getContentDocs, query, where, orderBy, limit, startAfter,
  type QueryConstraint, type QueryDocumentSnapshot, type DocumentData,
} from "@/lib/contentReads";
import { getMondayISO, XP } from "./userProgress";
import { progressChange, type Change } from "./progressChanges";
import { db } from "@/lib/firebase";
import { clearContentCache } from "@/lib/contentCache";
import type {
  Question,
  QuestionInput,
  QuestionFilters,
  QuestionProgress,
  QuestionType,
  Track,
} from "@/types/question";

const QUESTIONS_COL = "questions";
const USERS_COL = "users";

// ─── Read ─────────────────────────────────────────────────────────────────────

export async function getQuestion(id: string): Promise<Question | null> {
  const snap = await getDoc(doc(db, QUESTIONS_COL, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Question;
}

/** Fetch a question by its slug field (used by /q/[slug]/page.tsx) */
export async function getQuestionBySlug(
  slug: string,
): Promise<Question | null> {
  const q = query(
    contentCollection(QUESTIONS_COL),
    where("slug", "==", slug),
    where("status", "==", "published"),
  );
  const snap = await getContentDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() } as Question;
}

/** All published slugs — for generateStaticParams on /q/[slug] */
export async function getPublishedQuestionSlugs(): Promise<string[]> {
  const snap = await getContentDocs(
    query(contentCollection(QUESTIONS_COL), where("status", "==", "published")),
  );
  return snap.docs.map((d) => (d.data() as Question).slug).filter(Boolean);
}

/** All distinct published categories — replaces static CATEGORIES array */
export async function getPublishedCategories({ track }: { track?: string } = {}): Promise<string[]> {
  const constraints: QueryConstraint[] = [where("status", "==", "published")];
  if (track) constraints.push(where("track", "==", track));
  const snap = await getContentDocs(query(contentCollection(QUESTIONS_COL), ...constraints));
  const cats = new Set<string>();
  snap.docs.forEach((d) => {
    const cat = (d.data() as Question).category;
    if (cat) cats.add(cat);
  });
  return Array.from(cats).sort();
}

export interface GetQuestionsOptions {
  filters?: QuestionFilters;
  pageSize?: number;
  after?: QueryDocumentSnapshot<DocumentData>;
  orderByField?: keyof Question;
  orderDir?: "asc" | "desc";
}

export interface GetQuestionsResult {
  questions: Question[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function getQuestions(
  opts: GetQuestionsOptions = {},
): Promise<GetQuestionsResult> {
  const {
    filters = {},
    pageSize = 500,
    after: afterDoc,
    orderByField = "order",
    orderDir = "asc",
  } = opts;

  const constraints: QueryConstraint[] = [];

  if (filters.type) constraints.push(where("type", "==", filters.type));
  if (filters.track) constraints.push(where("track", "==", filters.track));
  if (filters.category)
    constraints.push(where("category", "==", filters.category));
  if (filters.difficulty)
    constraints.push(where("difficulty", "==", filters.difficulty));
  if (filters.isPro !== undefined)
    constraints.push(where("isPro", "==", filters.isPro));
  if (filters.isTricky !== undefined)
    constraints.push(where("isTricky", "==", filters.isTricky));
  if (filters.topicSlug)
    constraints.push(where("topicSlug", "==", filters.topicSlug));
  if (filters.status) constraints.push(where("status", "==", filters.status));
  else constraints.push(where("status", "==", "published"));

  constraints.push(orderBy(orderByField, orderDir));
  constraints.push(limit(pageSize + 1)); // fetch one extra to detect hasMore

  if (afterDoc) constraints.push(startAfter(afterDoc));

  const q = query(contentCollection(QUESTIONS_COL), ...constraints);
  const snap = await getContentDocs(q);

  const hasMore = snap.docs.length > pageSize;
  const docs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;

  return {
    questions: docs.map((d) => ({ id: d.id, ...d.data() }) as Question),
    lastDoc: docs.length > 0 ? docs[docs.length - 1] : null,
    hasMore,
  };
}

export async function getQuestionList(
  type?: QuestionType,
  track?: Track,
): Promise<
  Pick<
    Question,
    "id" | "slug" | "title" | "category" | "difficulty" | "isPro" | "order"
  >[]
> {
  const constraints: QueryConstraint[] = [
    where("status", "==", "published"),
    orderBy("order", "asc"),
  ];
  if (type) constraints.push(where("type", "==", type));
  if (track) constraints.push(where("track", "==", track));
  const snap = await getContentDocs(
    query(contentCollection(QUESTIONS_COL), ...constraints),
  );
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      slug: data.slug,
      title: data.title,
      category: data.category,
      difficulty: data.difficulty,
      isPro: data.isPro,
      order: data.order,
    };
  });
}

/** Get all unique categories for a given type/track */
export async function getCategories(
  type?: QuestionType,
  track?: Track,
): Promise<string[]> {
  const list = await getQuestionList(type, track);
  return [...new Set(list.map((q) => q.category))].sort();
}

// ─── Write (admin only) ───────────────────────────────────────────────────────

export async function createQuestion(
  input: QuestionInput,
  adminUid: string,
): Promise<string> {
  const ref = await addDoc(collection(db, QUESTIONS_COL), {
    ...input,
    createdBy: adminUid,
    viewCount: 0,
    solveCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  await clearContentCache("questions");
  return ref.id;
}

export async function updateQuestion(
  id: string,
  updates: Partial<QuestionInput>,
): Promise<void> {
  await updateDoc(doc(db, QUESTIONS_COL, id), {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
  await clearContentCache("questions");
}

export async function deleteQuestion(id: string): Promise<void> {
  await deleteDoc(doc(db, QUESTIONS_COL, id));
  await clearContentCache("questions");
}

export async function publishQuestion(id: string): Promise<void> {
  await updateDoc(doc(db, QUESTIONS_COL, id), {
    status: "published",
    updatedAt: new Date().toISOString(),
  });
  await clearContentCache("questions");
}

export async function archiveQuestion(id: string): Promise<void> {
  await updateDoc(doc(db, QUESTIONS_COL, id), {
    status: "archived",
    updatedAt: new Date().toISOString(),
  });
  await clearContentCache("questions");
}

/** Bulk update order field after drag-and-drop reordering */
export async function reorderQuestions(
  updates: { id: string; order: number }[],
): Promise<void> {
  const batch = writeBatch(db);
  updates.forEach(({ id, order }) => {
    batch.update(doc(db, QUESTIONS_COL, id), {
      order,
      updatedAt: new Date().toISOString(),
    });
  });
  await batch.commit();
  await clearContentCache("questions");
}

// ─── User Progress (subcollection) ───────────────────────────────────────────

export async function getQuestionProgress(
  uid: string,
  questionId: string,
): Promise<QuestionProgress | null> {
  const ref = doc(db, USERS_COL, uid, "progress", questionId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return snap.data() as QuestionProgress;
}

// Session cache for getAllProgress, so moving between pages doesn't re-read
// the whole subcollection (one read per question the user has touched).
// Writes from this tab update it in place; changes made on another device
// show up after the TTL or a reload.
const _progressCache = new Map<
  string,
  { data: QuestionProgress[]; fetchedAt: number }
>();
const PROGRESS_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

function freshProgress(uid: string) {
  const cached = _progressCache.get(uid);
  return cached && Date.now() - cached.fetchedAt < PROGRESS_CACHE_TTL_MS ? cached : null;
}

export async function getAllProgress(uid: string): Promise<QuestionProgress[]> {
  const cached = freshProgress(uid);
  if (cached) return [...cached.data];
  const snap = await getDocs(collection(db, USERS_COL, uid, "progress"));
  const data = snap.docs.map((d) => d.data() as QuestionProgress);
  _progressCache.set(uid, { data, fetchedAt: Date.now() });
  return [...data];
}

/** Drops the cached progress, so the next getAllProgress reads Firestore. */
export function invalidateProgressCache(uid: string) {
  _progressCache.delete(uid);
}

/** Applies a write to the cached copy, the same way the merge applies it. */
function patchProgressCache(uid: string, questionId: string, fields: Partial<QuestionProgress>) {
  const cached = _progressCache.get(uid);
  if (!cached) return;
  const i = cached.data.findIndex((p) => p.questionId === questionId);
  const next = { ...(i >= 0 ? cached.data[i] : { questionId }), ...fields } as QuestionProgress;
  cached.data = i >= 0 ? cached.data.map((p, j) => (j === i ? next : p)) : [...cached.data, next];
}

// Persist intent before the first await. Each question has one ordered queue.
// Reloads replay the latest desired fields, never an XP increment.
type Pending = { uid: string; questionId: string; change: Change };
const pending = new Map<string, Pending>();
const running = new Map<string, Promise<void>>();
const prefix = (uid: string) => "jsprep-progress:" + uid + ":";

function notifyProgress() {
  window.dispatchEvent(new Event("jsprep-progress"));
}

export function unsavedCount(uid: string) {
  return [...pending.values()].filter(item => item.uid === uid).length;
}

async function commitProgress({ uid, questionId, change }: Pending) {
  const ref = doc(db, USERS_COL, uid, "progress", questionId);
  const fields = await runTransaction(db, async tx => {
    const previous = (await tx.get(ref)).data() ?? {};
    const { next, delta, earned } = progressChange(previous, change);
    const now = new Date().toISOString();
    const patch: Partial<QuestionProgress> = {
      questionId, status: next, attempts: previous.attempts ?? 1,
      ...(change.isBookmarked !== undefined ? { isBookmarked: change.isBookmarked } : {}),
      ...(change.score !== undefined ? { score: change.score } : {}),
      ...(change.status ? { lastAttemptAt: now } : {}),
      ...(next === "mastered" && delta > 0 ? { masteredAt: now } : {}),
      ...(next === "solved" && earned ? { solvedAt: now } : {}),
    };
    tx.set(ref, patch, { merge: true });
    if (delta || earned) {
      const points = earned ? (next === "mastered" ? XP.MASTER_QUESTION : XP.SOLVE_OUTPUT) : 0;
      tx.update(doc(db, USERS_COL, uid), {
        xp: increment(points), weeklyXp: increment(points), weeklyXpResetDate: getMondayISO(),
        masteredCount: increment(delta),
      });
    }
    return patch;
  });
  patchProgressCache(uid, questionId, fields);
}

function drain(key: string): Promise<void> {
  const active = running.get(key);
  if (active) return active;
  const task = (async () => {
    while (pending.has(key)) {
      const item = pending.get(key)!;
      try {
        await commitProgress(item);
      } catch (error) {
        console.error("Progress is waiting to sync", error);
        invalidateProgressCache(item.uid);
        break;
      }
      if (pending.get(key) === item) {
        pending.delete(key);
        try {
          if (localStorage.getItem(key) === JSON.stringify(item)) localStorage.removeItem(key);
        } catch { /* storage unavailable */ }
      }
    }
  })().finally(() => {
    running.delete(key);
    notifyProgress();
  });
  running.set(key, task);
  return task;
}

export function retryProgress(uid: string) {
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix(uid)) || pending.has(key)) continue;
      const item: Pending = JSON.parse(localStorage.getItem(key)!);
      if (item.uid === uid && key === prefix(uid) + item.questionId) pending.set(key, item);
    }
  } catch { /* In-memory retries still work without storage. */ }
  return Promise.all([...pending.keys()].filter(k => k.startsWith(prefix(uid))).map(drain));
}

export function saveProgress(uid: string, questionId: string, change: Change) {
  const key = prefix(uid) + questionId;
  const item = { uid, questionId, change: { ...pending.get(key)?.change, ...change } };
  pending.set(key, item);
  try { localStorage.setItem(key, JSON.stringify(item)); } catch { /* in-memory retry */ }
  return drain(key);
}

// ─── Seed helper (run once from admin panel) ──────────────────────────────────

/**
 * Import legacy static questions from .ts files into Firestore.
 * Call this once from the admin panel.
 */
export async function seedQuestionsFromArray(
  questions: Omit<
    Question,
    "id" | "viewCount" | "solveCount" | "createdAt" | "updatedAt"
  >[],
  adminUid: string,
): Promise<{ created: number; errors: string[] }> {
  const errors: string[] = [];
  let created = 0;
  const batch = writeBatch(db);
  const colRef = collection(db, QUESTIONS_COL);

  for (const q of questions) {
    try {
      const newRef = doc(colRef);
      batch.set(newRef, {
        ...q,
        createdBy: adminUid,
        viewCount: 0,
        solveCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      created++;
      // Firestore batch max = 500 operations. Flush and restart every 400.
      if (created % 400 === 0) {
        await batch.commit();
      }
    } catch (e: any) {
      errors.push(`${q.slug}: ${e.message}`);
    }
  }

  await batch.commit();
  await clearContentCache("questions");
  return { created, errors };
}
