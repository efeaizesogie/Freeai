import type { ProviderId } from "../data/providers";

/**
 * Local-storage helpers for FreeAI. Keys live ONLY in the user's browser —
 * we never ship them anywhere. Treat this like the FreeLLMAPI dashboard:
 * single-user, personal-use only.
 */

const KEYS_STORAGE = "freeai.keys.v1";
const CHAT_STORAGE = "freeai.chats.v1";
const PREFS_STORAGE = "freeai.prefs.v1";

export interface ProviderKey {
  apiKey: string;
  /** Cloudflare needs this; ignored by everything else. */
  accountId?: string;
}

export type KeyStore = Partial<Record<ProviderId, ProviderKey>>;

export function loadKeys(): KeyStore {
  try {
    const raw = localStorage.getItem(KEYS_STORAGE);
    return raw ? (JSON.parse(raw) as KeyStore) : {};
  } catch {
    return {};
  }
}

export function saveKeys(keys: KeyStore): void {
  localStorage.setItem(KEYS_STORAGE, JSON.stringify(keys));
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
  /** Which provider answered (assistant messages only). */
  provider?: ProviderId;
  /** Which model id answered. */
  model?: string;
  /** Set when the request errored. */
  error?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  messages: ChatMessage[];
}

export function loadChats(): ChatSession[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE);
    return raw ? (JSON.parse(raw) as ChatSession[]) : [];
  } catch {
    return [];
  }
}

export function saveChats(sessions: ChatSession[]): void {
  localStorage.setItem(CHAT_STORAGE, JSON.stringify(sessions));
}

export interface Prefs {
  /** Selected provider id, or "auto" for the fallback router. */
  provider: ProviderId | "auto";
  /** Selected model id (must belong to provider). Empty when provider is "auto". */
  model: string;
  /** System prompt prepended to every chat. */
  systemPrompt: string;
}

export const DEFAULT_PREFS: Prefs = {
  provider: "auto",
  model: "",
  systemPrompt: "You are a helpful assistant.",
};

export function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE);
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : { ...DEFAULT_PREFS };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs: Prefs): void {
  localStorage.setItem(PREFS_STORAGE, JSON.stringify(prefs));
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
