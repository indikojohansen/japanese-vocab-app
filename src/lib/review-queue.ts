import { VaultIndexEntry, ReviewStore } from "./types";

function daysSince(dateStr: string): number {
  if (!dateStr) return 30;
  const diff = Date.now() - new Date(dateStr).getTime();
  return Math.min(30, Math.max(0, diff / (1000 * 60 * 60 * 24)));
}

function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function buildReviewQueue(
  allWords: VaultIndexEntry[],
  reviewData: ReviewStore,
  maxCards: number = 20
): VaultIndexEntry[] {
  const scored = allWords.map((word) => {
    const review = reviewData[word.id];
    const isNew = !review;
    const strength = review?.strength ?? 0;
    const days = daysSince(review?.lastReviewed ?? "");
    const priority = -strength + days * 0.5 + (isNew ? 3 : 0);
    return { word, priority };
  });

  scored.sort((a, b) => b.priority - a.priority);

  const pool = scored.slice(0, Math.ceil(maxCards * 1.5));
  const shuffled = shuffle(pool);

  return shuffled.slice(0, maxCards).map((s) => s.word);
}
