import type { AppData } from './types';

export const CACHE_VERSION = 3;

type CachedState = (AppData & { _version?: number }) | null;

let cachedState: CachedState = null;
let cachedCompanyId: string | null = null;

const ensureVersion = () => {
  if (cachedState && cachedState._version !== CACHE_VERSION) {
    cachedState = null;
    cachedCompanyId = null;
  }
};

ensureVersion();

export const getCachedCompanyId = () => {
  ensureVersion();
  return cachedCompanyId;
};

export const getCachedState = (companyId?: string | null): CachedState => {
  ensureVersion();
  if (!companyId) return null;
  if (companyId !== cachedCompanyId) return null;
  return cachedState;
};

export const setCachedState = (companyId: string, data: AppData) => {
  cachedCompanyId = companyId;
  cachedState = { ...data, _version: CACHE_VERSION };
};

export const clearCache = () => {
  cachedCompanyId = null;
  cachedState = null;
};
