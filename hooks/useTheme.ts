"use client";

import { useEffect, useState } from "react";

export type ThemeMode = "system" | "light" | "dark";

const THEME_STORAGE_KEY = "theme_mode";

export const useTheme = () => {
  const [themeMode, setThemeMode] = useState<ThemeMode>("system");

  useEffect(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
    if (saved && ["system", "light", "dark"].includes(saved)) {
      setThemeMode(saved);
    }
  }, []);

  useEffect(() => {
    const applyTheme = () => {
      const root = document.documentElement;
      if (themeMode === "dark") {
        root.classList.add("dark");
      } else if (themeMode === "light") {
        root.classList.remove("dark");
      } else {
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        if (prefersDark) {
          root.classList.add("dark");
        } else {
          root.classList.remove("dark");
        }
      }
    };

    applyTheme();
    localStorage.setItem(THEME_STORAGE_KEY, themeMode);

    if (themeMode === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const handler = () => applyTheme();
      mediaQuery.addEventListener("change", handler);
      return () => mediaQuery.removeEventListener("change", handler);
    }
  }, [themeMode]);

  const cycleTheme = () => {
    setThemeMode((prev) => {
      if (prev === "system") return "light";
      if (prev === "light") return "dark";
      return "system";
    });
  };

  const getThemeLabel = () => {
    if (themeMode === "light") return "浅色";
    if (themeMode === "dark") return "深色";
    return "系统";
  };

  return { themeMode, cycleTheme, getThemeLabel };
};
