"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Syringe,
  X,
} from "lucide-react";
import { useKila } from "@/context/KilaContext";
import KilaBrand from "@/components/KilaBrand";

const PUBLIC_NAV_LINKS = [
  { path: "/", label: "Beranda" },
  { path: "/tentang", label: "Tentang" },
  { path: "/cara-kerja", label: "Cara Kerja" },
  { path: "/cek-kms", label: "Cek KMS" },
  { path: "/jadwal", label: "Jadwal Posyandu" },
  { path: "/literasi", label: "Literasi" },
  { path: "/mitra", label: "Mitra" },
] as const;

const KADER_MANAGEMENT_LINKS = [
  { path: "/kader/sekali-catat", label: "Sekali Catat", icon: ClipboardList },
  { path: "/kader/stok", label: "Kelola Stok & Imunisasi", icon: Syringe },
  { path: "/kader/jadwal", label: "Kelola Jadwal", icon: CalendarIcon },
  { path: "/kader/rekap", label: "Rekap Bulanan", icon: FileText },
] as const;

export default function PublicNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, logout } = useKila();

  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const closeMenus = () => {
    setProfileDropdownOpen(false);
    setMobileNavOpen(false);
  };

  const handleLogout = () => {
    closeMenus();
    logout();
    router.push("/");
  };

  const isRouteActive = (targetPath: string) => {
    if (targetPath === "/") return pathname === "/";
    return pathname === targetPath || pathname?.startsWith(`${targetPath}/`);
  };

  return (
    <header className="sticky top-3 z-40 px-3 sm:px-6">
      <div className="max-w-7xl mx-auto neu-nav-bar rounded-full px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
        <KilaBrand onClick={closeMenus} />

        {/* Desktop: 7 Menu Publik (ditambah tombol ke-8 Login/Daftar atau Profile Dropdown di kanan) */}
        <nav
          className="hidden xl:flex items-center gap-1"
          aria-label="Navigasi publik KILA"
        >
          {PUBLIC_NAV_LINKS.map((item) => {
            const isActive = isRouteActive(item.path);
            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={closeMenus}
                className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all ${
                  isActive
                    ? "bg-[#B53D65] text-white shadow-xs"
                    : "text-[#543D48] hover:text-[#24151C] hover:bg-[#EFE2E7]/70"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Menu ke-8: Tombol Login/Daftar ATAU Profile Dropdown Kader */}
        <div className="flex items-center gap-2">
          {currentUser?.role === "kader" ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileDropdownOpen((v) => !v)}
                className="neu-btn px-3.5 py-2 rounded-full flex items-center gap-2.5 text-left"
                aria-expanded={profileDropdownOpen}
                aria-haspopup="menu"
              >
                <div className="w-7 h-7 rounded-full bg-[#B53D65] text-white flex items-center justify-center text-xs font-extrabold">
                  {currentUser.name[0]?.toUpperCase() ?? "K"}
                </div>
                <div className="hidden sm:block leading-tight">
                  <span className="text-xs font-extrabold text-[#24151C] block">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] font-semibold text-[#B53D65] block">
                    {currentUser.posyanduName ?? "Kader Posyandu"}
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-[#543D48] transition-transform ${
                    profileDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {profileDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setProfileDropdownOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="menu"
                    className="absolute right-0 mt-2.5 w-64 z-40 neu-surface rounded-3xl p-3 space-y-1"
                  >
                    <div className="px-3 py-2.5 border-b border-[#E5D2DA]">
                      <p className="text-xs font-extrabold text-[#24151C]">
                        {currentUser.name}
                      </p>
                      <p className="text-[11px] font-semibold text-[#B53D65] mt-0.5">
                        Kader • {currentUser.posyanduName ?? "Kota Cilegon"}
                      </p>
                    </div>

                    <p className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#6B535E]">
                      Menu Manajemen Kader
                    </p>

                    {KADER_MANAGEMENT_LINKS.map((item) => {
                      const Icon = item.icon;
                      const active = isRouteActive(item.path);
                      return (
                        <Link
                          key={item.path}
                          href={item.path}
                          role="menuitem"
                          onClick={closeMenus}
                          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-bold transition-colors ${
                            active
                              ? "bg-[#B53D65] text-white"
                              : "text-[#24151C] hover:bg-[#EFE2E7]"
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}

                    <div className="pt-1.5 mt-1.5 border-t border-[#E5D2DA]">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-bold text-[#A8244B] hover:bg-[#FCE8EE] transition-colors"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span>Keluar</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : currentUser?.role === "admin" ? (
            <div className="flex items-center gap-2">
              <Link
                href="/admin"
                onClick={closeMenus}
                className="neu-btn-primary px-4 sm:px-5 py-2.5 rounded-full text-xs font-bold text-white flex items-center gap-1.5"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard CMS</span>
              </Link>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={closeMenus}
              className="neu-btn-primary px-4 sm:px-5 py-2.5 rounded-full text-xs font-bold text-white flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Login / Daftar</span>
            </Link>
          )}

          {/* Mobile Hamburger Trigger */}
          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            className="xl:hidden neu-btn p-2.5 rounded-full text-[#24151C]"
            aria-label={mobileNavOpen ? "Tutup navigasi" : "Buka navigasi"}
            aria-expanded={mobileNavOpen}
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="xl:hidden max-w-7xl mx-auto mt-2 neu-surface rounded-3xl p-4 space-y-1.5">
          {PUBLIC_NAV_LINKS.map((item) => {
            const active = isRouteActive(item.path);
            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={closeMenus}
                className={`block w-full text-left px-4 py-2.5 rounded-2xl text-xs font-bold ${
                  active
                    ? "bg-[#B53D65] text-white"
                    : "text-[#24151C] hover:bg-[#EFE2E7]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {currentUser?.role === "kader" ? (
            <div className="pt-2 mt-2 border-t border-[#E5D2DA] space-y-1">
              <p className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6B535E]">
                Manajemen Kader ({currentUser.posyanduName})
              </p>
              {KADER_MANAGEMENT_LINKS.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.path);
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    onClick={closeMenus}
                    className={`w-full flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-xs font-bold ${
                      active
                        ? "bg-[#B53D65] text-white"
                        : "text-[#24151C] hover:bg-[#EFE2E7]"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-xs font-bold text-[#A8244B] hover:bg-[#FCE8EE]"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Keluar</span>
              </button>
            </div>
          ) : currentUser?.role === "admin" ? (
            <div className="pt-2 mt-2 border-t border-[#E5D2DA] space-y-1.5">
              <Link
                href="/admin"
                onClick={closeMenus}
                className="w-full neu-btn-primary px-4 py-2.5 rounded-2xl text-xs font-bold text-white flex items-center justify-center gap-1.5"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard CMS</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold text-[#A8244B] hover:bg-[#FCE8EE]"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Keluar</span>
              </button>
            </div>
          ) : (
            <div className="pt-2 mt-2 border-t border-[#E5D2DA]">
              <Link
                href="/login"
                onClick={closeMenus}
                className="w-full neu-btn-primary px-4 py-2.5 rounded-2xl text-xs font-bold text-white flex items-center justify-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Login / Daftar</span>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
