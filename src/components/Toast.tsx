"use client";

import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import type { ToastMessage } from "@/types/payroll";

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  const styles: Record<
    ToastMessage["tone"],
    { container: string; icon: typeof CheckCircle2 }
  > = {
    success: {
      container: "bg-slate-900 text-white border-emerald-500/40",
      icon: CheckCircle2,
    },
    warning: {
      container: "bg-amber-950 text-amber-50 border-amber-500/40",
      icon: AlertTriangle,
    },
    error: {
      container: "bg-rose-950 text-rose-50 border-rose-500/40",
      icon: XCircle,
    },
    info: {
      container: "bg-slate-900 text-white border-slate-700",
      icon: Info,
    },
  };

  const { container, icon: Icon } = styles[toast.tone];
  const iconColor =
    toast.tone === "success"
      ? "text-emerald-400"
      : toast.tone === "warning"
        ? "text-amber-400"
        : toast.tone === "error"
          ? "text-rose-400"
          : "text-slate-300";

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <div
        className={`animate-toast-in flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-xs font-semibold shadow-xl ${container}`}
      >
        <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
        <span className="leading-snug">{toast.text}</span>
      </div>
    </div>
  );
}

