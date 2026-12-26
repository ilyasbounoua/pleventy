"use client";

import { Flag } from "lucide-react";
import { useState } from "react";
import { report } from "./actions";

export function ReportButton({
  id,
  label,
  done,
}: {
  id: string;
  label: string;
  done: string;
}) {
  const [sent, setSent] = useState(false);
  return (
    <button
      type="button"
      disabled={sent}
      onClick={() => {
        setSent(true);
        report(id);
      }}
    >
      <Flag aria-hidden="true" />
      {sent ? done : label}
    </button>
  );
}
