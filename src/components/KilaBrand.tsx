"use client";

import Link from "next/link";
import { Heart } from "lucide-react";

interface KilaBrandProps {
  href?: string;
  onClick?: () => void;
  subtitle?: string;
}

export default function KilaBrand({
  href = "/",
  onClick,
  subtitle = "Kota Cilegon",
}: KilaBrandProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-center gap-2.5 select-none text-left rounded-2xl"
    >
      <div className="w-9 h-9 rounded-2xl neu-btn-primary flex items-center justify-center text-white shrink-0">
        <Heart className="w-4 h-4 fill-white/90 stroke-[2.2]" />
      </div>
      <div className="leading-none">
        <span className="text-lg font-extrabold tracking-[-0.045em] text-[#24151C] block">
          KILA
        </span>
        <span className="text-[10px] font-bold tracking-wider text-[#6B535E] uppercase block mt-0.5">
          {subtitle}
        </span>
      </div>
    </Link>
  );
}
