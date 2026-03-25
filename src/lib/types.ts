export interface WordExample {
  ja: string;
  en: string;
  linkedWords: string[];
}

export interface WordEntry {
  id: string;
  reading: string;
  meaning: string;
  example: WordExample;
  tags: string[];
  createdAt: string;
}

export interface VaultIndexEntry {
  id: string;
  reading: string;
  meaning: string;
  createdAt: string;
}
