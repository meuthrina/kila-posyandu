"use client";

import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";

interface StatusBadgeProps {
  status: string;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  if (
    status === "Normal" ||
    status === "Tersedia" ||
    status === "Aktif" ||
    status === "Terjadwal" ||
    status === "Publik" ||
    status === "Gizi baik"
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#E6F6EF] text-[#146E4B] border border-[#C5EAD9]">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        {status}
      </span>
    );
  }

  if (status === "Risiko pendek" || status === "Habis" || status === "Gizi buruk") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FCE8EE] text-[#A8244B] border border-[#F5C6D4]">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        {status}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FDF3E3] text-[#8F5300] border border-[#F3DBB2]">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
      {status}
    </span>
  );
}
