"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

const MIN_SCROLL = 600;

export function TopButton({ label }: { label: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => setVisible(scrollY > MIN_SCROLL);
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);

  if (!visible) return null;
  return (
    <button
      type="button"
      className="top primary"
      aria-label={label}
      title={label}
      onClick={() => scrollTo({ top: 0 })}
    >
      <ArrowUp aria-hidden="true" />
    </button>
  );
}
