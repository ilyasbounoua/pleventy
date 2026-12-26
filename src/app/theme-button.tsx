"use client";

import { SunMoon } from "lucide-react";
import { saveTheme } from "./actions";

export function ThemeButton({ label }: { label: string }) {
  function toggle() {
    const root = document.documentElement;
    const current =
      root.dataset.theme ??
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const theme = current === "dark" ? "light" : "dark";
    root.dataset.theme = theme;
    saveTheme(theme);
  }

  return (
    <button
      type="button"
      className="button"
      aria-label={label}
      title={label}
      onClick={toggle}
    >
      <SunMoon aria-hidden="true" />
    </button>
  );
}
