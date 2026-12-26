import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

export function Select(props: ComponentProps<"select">) {
  return (
    <span className="select">
      <select {...props} />
      <ChevronDown aria-hidden="true" />
    </span>
  );
}
