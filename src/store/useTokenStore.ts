import { create } from 'zustand';
import { NewTokenInput, Token } from '../types/token';
import { generateBackupCodes, getRemainingSeconds } from '../utils/totp';
import { storage } from '../utils/storage';
import { getApiUrl, fetchEncrypted } from '../api/client';
import { useAuthStore } from './useAuthStore';

interface TokenState {
  tokens: Token[];
  currentUserId: string | null;
  searchQuery: string;
  selectedProvider: string;
  remainingSeconds: number;
  copiedTokenId: string | null;
  isRefreshing: boolean;
  setSearchQuery: (query: string) => void;
  setSelectedProvider: (provider: string) => void;
  setRemainingSeconds: (seconds: number) => void;
  setCopiedTokenId: (id: string | null) => void;
  addToken: (input: NewTokenInput, userId?: string) => Promise<Token>;
  updateToken: (id: string, updates: Partial<Token>) => Promise<void>;
  deleteToken: (id: string) => Promise<void>;
  getTokenById: (id: string) => Token | undefined;
  loadTokens: (userId?: string) => Promise<void>;
  refreshTokens: () => Promise<void>;
  resetToDefault: () => Promise<void>;
}

export const getTokenStorageKey = (userId?: string | null) =>
  userId ? `fortress_tokens_user_${userId}` : 'fortress_tokens_guest';

export const normalizeToken = (t: any): Token => ({
  id: String(t.id || ''),
  userId: String(t.userId || t.user_id || ''),
  categoryId: String(t.categoryId || t.category_id || 'all'),
  issuer: String(t.issuer || ''),
  accountName: String(t.accountName || t.account_name || ''),
  secretKey: String(t.secretKey || t.secret_key || '').trim().toUpperCase().replace(/\s/g, ''),
  algorithm: t.algorithm || 'SHA1',
  digits: Number(t.digits) || 6,
  period: Number(t.period) || 30,
  iconType: t.iconType || t.icon_type || 'shield',
  notes: String(t.notes || ''),
  backupCodes: Array.isArray(t.backupCodes)
    ? t.backupCodes
    : (typeof t.backup_codes === 'string' ? JSON.parse(t.backup_codes || '[]') : []),
  createdAt: t.createdAt || t.created_at || new Date().toISOString(),
  updatedAt: t.updatedAt || t.updated_at || new Date().toISOString(),
});

/**
 * Robust equality check between two token lists.
 * Returns true if both lists have identical tokens, properties, and ordering.
 */
export const areTokenListsEqual = (a: Token[], b: Token[]): boolean => {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.length !== b.length) return false;

  for (let i = 0; i < a.length; i++) {
    const tA = a[i];
    const tB = b[i];
    if (
      tA.id !== tB.id ||
      tA.secretKey !== tB.secretKey ||
      tA.accountName !== tB.accountName ||
      tA.issuer !== tB.issuer ||
      tA.categoryId !== tB.categoryId ||
      tA.algorithm !== tB.algorithm ||
      tA.digits !== tB.digits ||
      tA.period !== tB.period ||
      tA.iconType !== tB.iconType ||
      (tA.notes || '') !== (tB.notes || '') ||
      (tA.backupCodes?.length || 0) !== (tB.backupCodes?.length || 0) ||
      JSON.stringify(tA.backupCodes || []) !== JSON.stringify(tB.backupCodes || [])
    ) {
      return false;
    }
  }
  return true;
};

// Synchronously rehydrate initial state on web if local storage exists
const getInitialTokens = (): Token[] => {
  try {
    const savedUser = storage.getSync<any>('fortress_auth_session_v1', null);
    if (savedUser && savedUser.id) {
      const savedTokens = storage.getSync<any[]>(getTokenStorageKey(savedUser.id), []);
      if (Array.isArray(savedTokens) && savedTokens.length > 0) {
        return savedTokens.map(normalizeToken);
      }
    }
  } catch {}
  return [];
};

const getInitialUserId = (): string | null => {
  try {
    const savedUser = storage.getSync<any>('fortress_auth_session_v1', null);
    if (savedUser && savedUser.id) {
      return savedUser.id;
    }
  } catch {}
  return null;
};

export const useTokenStore = create<TokenState>((set, get) => ({
  tokens: getInitialTokens(),
  currentUserId: getInitialUserId(),
  searchQuery: '',
  selectedProvider: 'all',
  remainingSeconds: getRemainingSeconds(30),
  copiedTokenId: null,
  isRefreshing: false,

  setSearchQuery: (searchQuery: string) => set({ searchQuery }),
  setSelectedProvider: (selectedProvider: string) => set({ selectedProvider }),
  setRemainingSeconds: (remainingSeconds: number) => set({ remainingSeconds }),
  setCopiedTokenId: (copiedTokenId: string | null) => set({ copiedTokenId }),

  addToken: async (input: NewTokenInput, passedUserId?: string) => {
    const userId = passedUserId || get().currentUserId || useAuthStore.getState().user?.id || 'usr_guest';
    const newToken: Token = {
      id: `token_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      categoryId: input.categoryId || 'all',
      issuer: input.issuer.trim(),
      accountName: input.accountName.trim(),
      secretKey: input.secretKey.trim().toUpperCase().replace(/\s/g, ''),
      algorithm: input.algorithm || 'SHA1',
      digits: input.digits || 6,
      period: input.period || 30,
      iconType: input.iconType || 'shield',
      backupCodes: input.backupCodes && input.backupCodes.length > 0 ? input.backupCodes : [],
      notes: input.notes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const next = [newToken, ...get().tokens];
    // Immediately persist locally
    set({ tokens: next });
    await storage.set(getTokenStorageKey(userId), next);

    // Try remote sync to Cloudflare Workers in background
    try {
      await fetchEncrypted(getApiUrl('/api/tokens'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newToken, userId }),
      });
    } catch (_) {}

    return newToken;
  },

  updateToken: async (id: string, updates: Partial<Token>) => {
    const userId = get().currentUserId || useAuthStore.getState().user?.id || 'usr_guest';
    const next = get().tokens.map((t) => {
      if (t.id === id) {
        return {
          ...t,
          ...updates,
          updatedAt: new Date().toISOString(),
        };
      }
      return t;
    });

    // Immediately persist locally
    set({ tokens: next });
    await storage.set(getTokenStorageKey(userId), next);

    // Sync remote in background
    try {
      await fetchEncrypted(getApiUrl(`/api/tokens/${id}`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...updates, userId }),
      });
    } catch (_) {}
  },

  deleteToken: async (id: string) => {
    const userId = get().currentUserId || useAuthStore.getState().user?.id || 'usr_guest';
    const next = get().tokens.filter((t) => t.id !== id);
    // Immediately persist locally
    set({ tokens: next });
    await storage.set(getTokenStorageKey(userId), next);

    // Sync remote in background
    try {
      await fetchEncrypted(getApiUrl(`/api/tokens/${id}?userId=${userId}`), {
        method: 'DELETE',
      });
    } catch (_) {}
  },

  getTokenById: (id: string) => {
    return get().tokens.find((t) => t.id === id);
  },

  loadTokens: async (userId?: string) => {
    const activeUserId = userId || get().currentUserId || useAuthStore.getState().user?.id;
    set({ currentUserId: activeUserId || null });

    if (!activeUserId) {
      set({ tokens: [] });
      return;
    }

    const storageKey = getTokenStorageKey(activeUserId);

    // 1. Immediately read from local storage so tokens are accessible offline and without waiting for network
    const localData = await storage.get<Token[]>(storageKey, []);
    const localTokens = (localData || []).map(normalizeToken);

    // Immediately show local tokens to ensure zero latency and offline availability
    const currentInMemory = get().tokens;
    if (currentInMemory.length === 0 || !areTokenListsEqual(currentInMemory, localTokens)) {
      set({ tokens: localTokens });
    }

    // 2. In the background, fetch remote tokens from Cloudflare D1
    try {
      const res = await fetchEncrypted(getApiUrl(`/api/tokens?userId=${activeUserId}`));
      if (res.ok) {
        const remoteData = await res.json();
        if (Array.isArray(remoteData)) {
          const serverTokens = remoteData.map(normalizeToken);
          const current = get().tokens;

          // Only dynamically update local tokens and storage if server data is inconsistent!
          if (!areTokenListsEqual(current, serverTokens)) {
            set({ tokens: serverTokens });
            await storage.set(storageKey, serverTokens);
          }
        }
      }
    } catch (err) {
      // Offline / network failure: keep local cached tokens seamlessly
    }
  },

  refreshTokens: async () => {
    const activeUserId = get().currentUserId || useAuthStore.getState().user?.id;
    if (!activeUserId) return;
    set({ isRefreshing: true });
    try {
      const res = await fetchEncrypted(getApiUrl(`/api/tokens?userId=${activeUserId}`));
      if (res.ok) {
        const remoteTokens = await res.json();
        if (Array.isArray(remoteTokens)) {
          const serverTokens = remoteTokens.map(normalizeToken);
          const current = get().tokens;

          // Only dynamically update if inconsistent
          if (!areTokenListsEqual(current, serverTokens)) {
            set({ tokens: serverTokens });
            const storageKey = getTokenStorageKey(activeUserId);
            await storage.set(storageKey, serverTokens);
          }
        }
      }
    } catch (_) {
      // Network error / offline: local tokens remain untouched
    } finally {
      set({ isRefreshing: false });
    }
  },

  resetToDefault: async () => {
    const userId = get().currentUserId;
    set({ tokens: [] });
    if (userId) {
      await storage.set(getTokenStorageKey(userId), []);
    }
  },
}));
