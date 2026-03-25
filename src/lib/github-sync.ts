import * as FileSystem from "expo-file-system/legacy";
import { GITHUB_CONFIG } from "../constants/config";
import { VaultIndexEntry, WordEntry } from "./types";

const VAULT_DIR = FileSystem.documentDirectory + "vault/";
const INDEX_FILE = VAULT_DIR + "_index.json";
const SYNC_META_FILE = VAULT_DIR + "_sync-meta.json";

interface SyncMeta {
  lastSyncedAt: string;
  wordCount: number;
}

export interface SyncResult {
  success: boolean;
  newWords: number;
  totalWords: number;
  error?: string;
}

function rawUrl(filePath: string): string {
  const { owner, repo, branch } = GITHUB_CONFIG;
  const encoded = filePath
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
  return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${encoded}`;
}

function fetchHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  if (GITHUB_CONFIG.token) {
    headers["Authorization"] = `token ${GITHUB_CONFIG.token}`;
  }
  return headers;
}

async function ensureVaultDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(VAULT_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(VAULT_DIR, { intermediates: true });
  }
}

export async function readLocalIndex(): Promise<VaultIndexEntry[]> {
  try {
    const info = await FileSystem.getInfoAsync(INDEX_FILE);
    if (!info.exists) return [];
    const json = await FileSystem.readAsStringAsync(INDEX_FILE);
    return JSON.parse(json);
  } catch {
    return [];
  }
}

export async function readLocalEntry(id: string): Promise<WordEntry | null> {
  try {
    const path = VAULT_DIR + id + ".json";
    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists) return null;
    const json = await FileSystem.readAsStringAsync(path);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export async function getSyncMeta(): Promise<SyncMeta | null> {
  try {
    const info = await FileSystem.getInfoAsync(SYNC_META_FILE);
    if (!info.exists) return null;
    const json = await FileSystem.readAsStringAsync(SYNC_META_FILE);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export async function syncAll(): Promise<SyncResult> {
  try {
    await ensureVaultDir();

    const indexResponse = await fetch(rawUrl("vault/_index.json"), {
      headers: fetchHeaders(),
    });

    if (!indexResponse.ok) {
      return {
        success: false,
        newWords: 0,
        totalWords: 0,
        error: `Failed to fetch index: ${indexResponse.status}`,
      };
    }

    const remoteIndex: VaultIndexEntry[] = await indexResponse.json();
    const localIndex = await readLocalIndex();
    const localIds = new Set(localIndex.map((e) => e.id));

    const toFetch = remoteIndex.filter((entry) => !localIds.has(entry.id));

    let fetched = 0;
    for (let i = 0; i < toFetch.length; i += 5) {
      const batch = toFetch.slice(i, i + 5);
      await Promise.all(
        batch.map(async (entry) => {
          try {
            const response = await fetch(rawUrl(`vault/${entry.id}.json`), {
              headers: fetchHeaders(),
            });
            if (response.ok) {
              const text = await response.text();
              await FileSystem.writeAsStringAsync(
                VAULT_DIR + entry.id + ".json",
                text
              );
              fetched++;
            }
          } catch {
            // Skip individual file failures
          }
        })
      );
    }

    await FileSystem.writeAsStringAsync(
      INDEX_FILE,
      JSON.stringify(remoteIndex, null, 2)
    );

    const meta: SyncMeta = {
      lastSyncedAt: new Date().toISOString(),
      wordCount: remoteIndex.length,
    };
    await FileSystem.writeAsStringAsync(SYNC_META_FILE, JSON.stringify(meta));

    return {
      success: true,
      newWords: fetched,
      totalWords: remoteIndex.length,
    };
  } catch (err) {
    return {
      success: false,
      newWords: 0,
      totalWords: 0,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}
