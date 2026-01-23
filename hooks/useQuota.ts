"use client";

import { useCallback, useEffect, useState } from "react";
import { AuthFile } from "@/types/auth";
import { QuotaState } from "@/types/quota";
import { apiFetch } from "@/services/quota/apiClient";
import { fetchQuotaForFile, getProviderType } from "@/services/quota/providers";
import { CACHE_KEY, clearQuotaCache, loadQuotaCache, saveQuotaCache } from "@/utils/quotaCache";

type UsageStatsResponse = {
  byAuthIndex?: Record<string, { success: number; failure: number }>;
};

const fetchUsageStats = async () => {
  try {
    const res = await apiFetch("/usage");
    const payload = (await res.json()) as UsageStatsResponse;
    return payload.byAuthIndex || {};
  } catch {
    return {} as Record<string, { success: number; failure: number }>;
  }
};

export const useQuota = () => {
  const [authFiles, setAuthFiles] = useState<AuthFile[]>([]);
  const [quotas, setQuotas] = useState<Record<string, QuotaState>>({});
  const [globalLoading, setGlobalLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [cacheLoaded, setCacheLoaded] = useState(false);

  const loadAuthFiles = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      clearQuotaCache();
    }

    setGlobalLoading(true);
    setGlobalError(null);
    try {
      const res = await apiFetch("/auth-files");
      const data = await res.json();
      const files: AuthFile[] = data.files || [];
      setAuthFiles(files);

      const usageStatsPromise = fetchUsageStats();

      const initialQuotas: Record<string, QuotaState> = {};
      files.forEach((f) => {
        initialQuotas[f.authIndex] = { loading: true };
      });
      setQuotas(initialQuotas);

      const fetchPromises = files.map(async (f) => {
        const isRuntimeOnly = f.runtimeOnly;
        const provider = getProviderType(f);
        if (provider === "gemini-cli" && isRuntimeOnly) {
          return { key: f.authIndex, state: { loading: false, error: "Runtime-only (Skipped)", lastUpdated: Date.now() } as QuotaState };
        }

        try {
          const resultData = await fetchQuotaForFile(f);
          return { key: f.authIndex, state: { loading: false, data: resultData, lastUpdated: Date.now() } as QuotaState };
        } catch (e: unknown) {
          return { key: f.authIndex, state: { loading: false, error: e instanceof Error ? e.message : String(e), lastUpdated: Date.now() } as QuotaState };
        }
      });

      const results = await Promise.all(fetchPromises);
      const usageStats = await usageStatsPromise;
      const newQuotas: Record<string, QuotaState> = {};
      results.forEach((r) => {
        const stats = usageStats[r.key] || { success: 0, failure: 0 };
        newQuotas[r.key] = {
          ...r.state,
          successCount: stats.success,
          failureCount: stats.failure,
        };
      });
      setQuotas(newQuotas);
      saveQuotaCache(files, newQuotas);
    } catch (e: unknown) {
      setGlobalError(e instanceof Error ? e.message : String(e));
    } finally {
      setGlobalLoading(false);
    }
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (autoRefresh) {
      interval = setInterval(() => {
        loadAuthFiles(true);
      }, 60000);
    }
    return () => clearInterval(interval);
  }, [autoRefresh, loadAuthFiles]);

  useEffect(() => {
    if (cacheLoaded) return;

    const cached = loadQuotaCache();
    if (cached && cached.authFiles.length > 0) {
      setAuthFiles(cached.authFiles);
      setQuotas(cached.quotas);
      setCacheLoaded(true);
      return;
    }

    setCacheLoaded(true);
    if (!globalError) {
      loadAuthFiles(false);
    }
  }, [cacheLoaded, globalError, loadAuthFiles]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        const cached = loadQuotaCache();
        if (!cached && authFiles.length > 0) {
          loadAuthFiles(true);
        }
      }
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === CACHE_KEY && e.newValue === null) {
        loadAuthFiles(true);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("storage", handleStorageChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [authFiles.length, loadAuthFiles]);

  return {
    authFiles,
    quotas,
    globalLoading,
    globalError,
    autoRefresh,
    setAutoRefresh,
    loadAuthFiles,
  };
};
