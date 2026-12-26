"use client";

import { ChevronDown } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";

export function Dropdown({
  className,
  label,
  summary,
  children,
}: {
  className: string;
  label: string;
  summary: ReactNode;
  children: ReactNode;
}) {
  const details = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function closeOutside({ target }: Event) {
      const element = details.current;
      if (element && !element.contains(target as Node)) element.open = false;
    }
    function closeOnEscape({ key }: KeyboardEvent) {
      const element = details.current;
      if (key !== "Escape" || !element?.open) return;
      element.open = false;
      element.querySelector("summary")?.focus();
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <details
      ref={details}
      className={`dropdown ${className}`}
      onToggle={({ currentTarget }) => {
        if (!currentTarget.open) return;
        currentTarget
          .querySelector<HTMLInputElement>("[type=search]")
          ?.focus({ preventScroll: true });
      }}
    >
      <summary className="button" aria-label={label}>
        {summary}
        <ChevronDown aria-hidden="true" />
      </summary>
      <div className="menu">{children}</div>
    </details>
  );
}
