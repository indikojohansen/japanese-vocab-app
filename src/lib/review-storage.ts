import * as FileSystem from "expo-file-system/legacy";
import { ReviewStore } from "./types";

const VAULT_DIR = FileSystem.documentDirectory + "vault/";
const REVIEW_FILE = VAULT_DIR + "_review-data.json";

export async function readReviewData(): Promise<ReviewStore> {
  try {
    const info = await FileSystem.getInfoAsync(REVIEW_FILE);
    if (!info.exists) return {};
    const json = await FileSystem.readAsStringAsync(REVIEW_FILE);
    return JSON.parse(json);
  } catch {
    return {};
  }
}

export async function writeReviewData(data: ReviewStore): Promise<void> {
  await FileSystem.writeAsStringAsync(REVIEW_FILE, JSON.stringify(data));
}

export async function recordReview(
  wordId: string,
  known: boolean
): Promise<ReviewStore> {
  const data = await readReviewData();
  const current = data[wordId] || { strength: 0, lastReviewed: "", reviewCount: 0 };

  const delta = known ? 1 : -2;
  const newStrength = Math.max(-5, Math.min(5, current.strength + delta));

  data[wordId] = {
    strength: newStrength,
    lastReviewed: new Date().toISOString(),
    reviewCount: current.reviewCount + 1,
  };

  await writeReviewData(data);
  return data;
}
