import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { VaultIndexEntry, WordEntry } from "./types";
import { readLocalIndex, readLocalEntry, syncAll, getSyncMeta, SyncResult } from "./github-sync";

interface VaultContextType {
  index: VaultIndexEntry[];
  getEntry: (id: string) => WordEntry | null;
  allWordIds: string[];
  isLoading: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  sync: () => Promise<SyncResult>;
}

const VaultContext = createContext<VaultContextType | null>(null);

export function useVault(): VaultContextType {
  const ctx = useContext(VaultContext);
  if (!ctx) throw new Error("useVault must be used within VaultProvider");
  return ctx;
}

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const [index, setIndex] = useState<VaultIndexEntry[]>([]);
  const [entries, setEntries] = useState<Map<string, WordEntry>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const loadFromDisk = useCallback(async () => {
    const localIndex = await readLocalIndex();
    const entryMap = new Map<string, WordEntry>();

    await Promise.all(
      localIndex.map(async (item) => {
        const entry = await readLocalEntry(item.id);
        if (entry) entryMap.set(item.id, entry);
      })
    );

    setIndex(localIndex);
    setEntries(entryMap);
  }, []);

  useEffect(() => {
    (async () => {
      const meta = await getSyncMeta();
      if (meta) {
        setLastSyncedAt(meta.lastSyncedAt);
        await loadFromDisk();
        setIsLoading(false);
      } else {
        // First launch — auto-sync
        setIsLoading(false);
        setIsSyncing(true);
        const result = await syncAll();
        setIsSyncing(false);
        if (result.success) {
          setLastSyncedAt(new Date().toISOString());
          await loadFromDisk();
        }
      }
    })();
  }, [loadFromDisk]);

  const sync = useCallback(async (): Promise<SyncResult> => {
    setIsSyncing(true);
    const result = await syncAll();
    if (result.success) {
      setLastSyncedAt(new Date().toISOString());
      await loadFromDisk();
    }
    setIsSyncing(false);
    return result;
  }, [loadFromDisk]);

  const getEntry = useCallback(
    (id: string): WordEntry | null => entries.get(id) ?? null,
    [entries]
  );

  const allWordIds = React.useMemo(() => index.map((e) => e.id), [index]);

  return (
    <VaultContext.Provider
      value={{ index, getEntry, allWordIds, isLoading, isSyncing, lastSyncedAt, sync }}
    >
      {children}
    </VaultContext.Provider>
  );
}
