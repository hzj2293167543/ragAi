import type { LabelHTMLAttributes } from "react";

import { cn } from "../../lib/utils";

type LabelProps = LabelHTMLAttributes<HTMLLabelElement>;

export function Label({ className, ...props }: LabelProps) {
  // htmlFor / children 由调用方传入，与 shadcn Label 用法一致
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: reusable primitive; control wired at call site
    <label className={cn("text-sm font-medium text-gray-700", className)} {...props} />
  );
}
