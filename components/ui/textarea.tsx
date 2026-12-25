import * as React from "react";
import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "min-h-24 w-full rounded-xl border border-line bg-surface px-3 py-2 text-ink placeholder:text-muted",
        className,
      )}
      {...props}
    />
  );
}
