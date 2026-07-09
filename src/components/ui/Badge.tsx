import { cn } from "@/lib/utils";

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: "default" | "success" | "muted";
  className?: string;
}) {
  const variantClasses = {
    default: "bg-brand-50 text-brand-700",
    success: "bg-green-50 text-green-700",
    muted: "bg-slate-100 text-slate-500",
  }[variant];

  return (
    <span className={cn("inline-block rounded-full px-2 py-0.5 text-xs font-medium", variantClasses, className)}>
      {children}
    </span>
  );
}
