/**
 * Navbar portal publik KILA (8 menu) dengan status autentikasi Better Auth real-time.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2A & 2B),
 *        docs/context/changelog-keputusan.md (ADR-004 — Better Auth),
 *        AGENTS.md (Peta Navigasi & RBAC).
 */

"use client";

import { useEffect, useState } from "react";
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
import { signOut, useSession } from "@/lib/auth-client";
import { countPendingVisits } from "@/lib/offlineQueue";
import KilaBrand from "@/components/KilaBrand";

// Daftar 7 tautan navigasi publik utama pada bilah atas
const PUBLIC_NAV_LINKS = [
  { path: "/", label: "Beranda" },
  { path: "/tentang", label: "Tentang" },
  { path: "/cara-kerja", label: "Cara Kerja" },
  { path: "/cek-kms", label: "Cek KMS" },
  { path: "/jadwal", label: "Jadwal Posyandu" },
  { path: "/literasi", label: "Literasi" },
  { path: "/mitra", label: "Mitra" },
] as const;

// Daftar menu manajemen khusus Kader yang tampil di dalam Profile Dropdown setelah login
const KADER_MANAGEMENT_LINKS = [
  { path: "/kader/sekali-catat", label: "Sekali Catat", icon: ClipboardList },
  { path: "/kader/stok", label: "Kelola Stok & Imunisasi", icon: Syringe },
  { path: "/kader/jadwal", label: "Kelola Jadwal", icon: CalendarIcon },
  { path: "/kader/rekap", label: "Rekap Bulanan", icon: FileText },
] as const;

// Tipe ringkas unit Posyandu untuk menampilkan label penugasan Kader di navbar
interface PublicPosyanduOption {
  id: string;
  name: string;
}

// Komponen navbar publik dengan integrasi sesi Better Auth (useSession & signOut)
export default function PublicNavbar() {
  // Hook routing Next.js App Router
  const pathname = usePathname();
  const router = useRouter();
  // Membaca sesi Better Auth aktif di sisi klien
  const { data: session, isPending } = useSession();

  // State buka/tutup dropdown profil desktop & drawer mobile
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  // State cache nama Posyandu penugasan Kader hasil lookup API publik
  const [posyanduLookup, setPosyanduLookup] = useState<{
    id: string;
    name: string;
  } | null>(null);
  // State loading proses keluar (logout)
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Normalisasi peran pengguna aktif dari sesi Better Auth
  const rawRole = String(session?.user?.role ?? "").toUpperCase();
  const isKader = Boolean(session?.user) && rawRole === "KADER";
  const isAdmin = Boolean(session?.user) && rawRole === "ADMIN";
  const userName = session?.user?.name ?? "Pengguna";
  const userPosyanduId =
    typeof session?.user?.posyanduId === "string" ? session.user.posyanduId : null;
  // Nama Posyandu aktif diturunkan dari hasil lookup yang cocok dengan userPosyanduId
  const posyanduName =
    isKader && userPosyanduId && posyanduLookup?.id === userPosyanduId
      ? posyanduLookup.name
      : null;

  // Memuat nama Posyandu penugasan Kader dari endpoint publik bila posyanduId tersedia
  useEffect(() => {
    if (!isKader || !userPosyanduId) return;

    let cancelled = false;
    // Mengambil daftar Posyandu aktif untuk mencocokkan nama penugasan Kader
    const loadPosyanduName = async () => {
      try {
        const res = await fetch("/api/public/posyandu");
        if (!res.ok) return;
        const json = (await res.json()) as { data?: PublicPosyanduOption[] };
        const matched = json.data?.find((p) => p.id === userPosyanduId);
        if (!cancelled && matched) {
          setPosyanduLookup({ id: userPosyanduId, name: matched.name });
        }
      } catch {
        // Biarkan fallback label default bila jaringan gagal
      }
    };

    void loadPosyanduName();
    return () => {
      cancelled = true;
    };
  }, [isKader, userPosyanduId]);

  // Menutup semua menu pop-up & drawer navigasi
  const closeMenus = () => {
    setProfileDropdownOpen(false);
    setMobileNavOpen(false);
  };

  // Mengakhiri sesi Better Auth di server (peringatkan jika masih ada draf offline pending pada perangkat bersama)
  const handleLogout = async () => {
    if (isKader && session?.user?.id && userPosyanduId) {
      const pendingCount = countPendingVisits(session.user.id, userPosyanduId);
      if (pendingCount > 0) {
        const confirmed = window.confirm(
          `Masih ada ${pendingCount} draf kunjungan offline yang belum tersinkronisasi di perangkat ini. Tetap keluar sekarang?`
        );
        if (!confirmed) return;
      }
    }

    closeMenus();
    setIsLoggingOut(true);
    try {
      await signOut();
      router.push("/");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Memeriksa apakah rute saat ini cocok dengan tautan navigasi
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

        {/* Menu ke-8: Tombol Login/Daftar ATAU Profile Dropdown Kader / Panel Admin */}
        <div className="flex items-center gap-2">
          {isPending ? (
            <span className="neu-btn px-4 py-2 rounded-full text-xs font-bold text-[#6B535E]">
              Memuat sesi...
            </span>
          ) : isKader ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileDropdownOpen((v) => !v)}
                className="neu-btn px-3.5 py-2 rounded-full flex items-center gap-2.5 text-left"
                aria-expanded={profileDropdownOpen}
                aria-haspopup="menu"
              >
                <div className="w-7 h-7 rounded-full bg-[#B53D65] text-white flex items-center justify-center text-xs font-extrabold">
                  {userName[0]?.toUpperCase() ?? "K"}
                </div>
                <div className="hidden sm:block leading-tight">
                  <span className="text-xs font-extrabold text-[#24151C] block">
                    {userName}
                  </span>
                  <span className="text-[10px] font-semibold text-[#B53D65] block">
                    {posyanduName ?? "Kader Posyandu"}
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
                        {userName}
                      </p>
                      <p className="text-[11px] font-semibold text-[#B53D65] mt-0.5">
                        Kader • {posyanduName ?? "Posyandu Penugasan"}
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
                        disabled={isLoggingOut}
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-bold text-[#A8244B] hover:bg-[#FCE8EE] transition-colors disabled:opacity-60"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span>{isLoggingOut ? "Keluar..." : "Keluar"}</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : isAdmin ? (
            <div className="flex items-center gap-2">
              <Link
                href="/admin"
                onClick={closeMenus}
                className="neu-btn-primary px-4 sm:px-5 py-2.5 rounded-full text-xs font-bold text-white flex items-center gap-1.5"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard CMS</span>
              </Link>
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={handleLogout}
                className="hidden sm:inline-flex neu-btn px-3.5 py-2.5 rounded-full text-xs font-bold text-[#A8244B] items-center gap-1.5 disabled:opacity-60"
                aria-label="Keluar dari akun Administrator"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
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

          {isKader ? (
            <div className="pt-2 mt-2 border-t border-[#E5D2DA] space-y-1">
              <p className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6B535E]">
                Manajemen Kader ({posyanduName ?? "Posyandu"})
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
                disabled={isLoggingOut}
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-xs font-bold text-[#A8244B] hover:bg-[#FCE8EE] disabled:opacity-60"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{isLoggingOut ? "Keluar..." : "Keluar"}</span>
              </button>
            </div>
          ) : isAdmin ? (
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
                disabled={isLoggingOut}
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold text-[#A8244B] hover:bg-[#FCE8EE] disabled:opacity-60"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{isLoggingOut ? "Keluar..." : "Keluar"}</span>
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
