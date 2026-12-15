"use client";

import { AlertTriangle, CheckCircle2, Sparkles, X } from "lucide-react";
import { useKila } from "@/context/KilaContext";

export default function ToastBanner() {
  const { toast, dismissToast } = useKila();

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-20 right-4 sm:right-6 z-50 max-w-md neu-surface rounded-2xl px-4 py-3.5 flex items-start gap-3 border-l-4 border-l-[#B53D65]"
    >
      {toast.type === "success" && (
        <CheckCircle2 className="w-5 h-5 text-[#146E4B] shrink-0 mt-0.5" />
      )}
      {toast.type === "warning" && (
        <AlertTriangle className="w-5 h-5 text-[#8F5300] shrink-0 mt-0.5" />
      )}
      {toast.type === "info" && (
        <Sparkles className="w-5 h-5 text-[#B53D65] shrink-0 mt-0.5" />
      )}
      <p className="text-xs sm:text-sm font-semibold text-[#24151C] leading-snug">
        {toast.message}
      </p>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Tutup notifikasi"
        className="text-[#6B535E] hover:text-[#24151C] ml-1"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
