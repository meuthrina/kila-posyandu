/**
 * Halaman Masuk & Daftar Kader Baru terhubung ke Better Auth (`authClient`) dan `GET /api/public/posyandu`.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2A & 2B),
 *        docs/context/audit-etika-AI.md (R2 — tanpa kredensial demo hardcoded di kode frontend),
 *        docs/context/changelog-keputusan.md (ADR-004).
 */

"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { authClient, signIn, signUp, useSession } from "@/lib/auth-client";

// Struktur opsi Posyandu aktif dari GET /api/public/posyandu
interface PublicPosyanduItem {
  id: string;
  code: string;
  name: string;
  kelurahan: string;
  city: string;
}

// Halaman autentikasi Masuk (Kader/Admin) dan Daftar Kader Baru
export default function LoginDaftarPage() {
  // Router Next.js untuk pengalihan pasca-login sesuai peran RBAC
  const router = useRouter();
  // Membaca sesi Better Auth aktif (redirect otomatis bila sudah login)
  const { data: session, isPending: isSessionPending } = useSession();

  // State tab aktif (login atau register)
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  // State daftar Posyandu aktif dari REST API publik
  const [posyanduList, setPosyanduList] = useState<PublicPosyanduItem[]>([]);
  const [isLoadingPosyandu, setIsLoadingPosyandu] = useState<boolean>(true);
  const [posyanduError, setPosyanduError] = useState<string>("");
  const [selectedPosyanduId, setSelectedPosyanduId] = useState<string>("");

  // State form Login
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  // State form Daftar Kader Baru
  const [regName, setRegName] = useState<string>("");
  const [regEmail, setRegEmail] = useState<string>("");
  const [regPassword, setRegPassword] = useState<string>("");

  // State submit, error, dan pesan sukses
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [successMsg, setSuccessMsg] = useState<string>("");

  // Mengarahkan pengguna yang sudah memiliki sesi aktif ke panel sesuai perannya
  useEffect(() => {
    if (isSessionPending || !session?.user) return;
    const role = String(session.user.role ?? "KADER").toUpperCase();
    router.replace(role === "ADMIN" ? "/admin" : "/kader/sekali-catat");
  }, [session, isSessionPending, router]);

  // Memuat pilihan unit Posyandu aktif dari GET /api/public/posyandu
  useEffect(() => {
    let cancelled = false;
    const loadPosyandu = async () => {
      setIsLoadingPosyandu(true);
      setPosyanduError("");
      try {
        const res = await fetch("/api/public/posyandu");
        if (!res.ok) {
          throw new Error("Gagal memuat daftar Posyandu.");
        }
        const json = (await res.json()) as { data?: PublicPosyanduItem[] };
        const items = json.data ?? [];
        if (!cancelled) {
          setPosyanduList(items);
          if (items[0]) {
            setSelectedPosyanduId(items[0].id);
          }
        }
      } catch {
        if (!cancelled) {
          setPosyanduError("Gagal memuat daftar Posyandu. Muat ulang halaman untuk mencoba lagi.");
        }
      } finally {
        if (!cancelled) {
          setIsLoadingPosyandu(false);
        }
      }
    };

    void loadPosyandu();
    return () => {
      cancelled = true;
    };
  }, []);

  // ID Posyandu terpilih yang selalu valid terhadap daftar aktif
  const activePosyanduId = posyanduList.some((p) => p.id === selectedPosyanduId)
    ? selectedPosyanduId
    : (posyanduList[0]?.id ?? "");

  // Menangani login email & kata sandi melalui Better Auth lalu redirect sesuai peran
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setIsSubmitting(true);

    try {
      const result = await signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (result.error) {
        setError(
          result.error.message ||
            "Email atau kata sandi tidak valid. Periksa kembali kredensial Anda."
        );
        return;
      }

      // Ambil sesi terbaru dari server untuk memastikan role RBAC aktual
      const sessionRes = await authClient.getSession();
      const role = String(sessionRes.data?.user?.role ?? "KADER").toUpperCase();
      router.push(role === "ADMIN" ? "/admin" : "/kader/sekali-catat");
      router.refresh();
    } catch {
      setError("Terjadi gangguan jaringan saat mencoba masuk. Silakan coba kembali.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Menangani pendaftaran akun Kader baru (terikat pada posyanduId pilihan, role selalu KADER di server)
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!activePosyanduId) {
      setError("Silakan pilih Posyandu tugas sebelum mendaftar.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signUp.email({
        name: regName.trim(),
        email: regEmail.trim().toLowerCase(),
        password: regPassword,
        posyanduId: activePosyanduId,
      });

      if (result.error) {
        setError(
          result.error.message ||
            "Gagal mendaftarkan akun Kader. Pastikan email belum digunakan."
        );
        return;
      }

      setSuccessMsg("Pendaftaran berhasil! Mengarahkan ke panel Kader...");
      router.push("/kader/sekali-catat");
      router.refresh();
    } catch {
      setError("Terjadi gangguan jaringan saat mendaftar. Silakan coba kembali.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-4 space-y-6">
      <div className="neu-surface rounded-[28px] p-6 sm:p-8 space-y-5">
        {/* Tab Switcher Login / Daftar */}
        <div className="neu-inset p-1 rounded-full grid grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setAuthTab("login");
              setError("");
              setSuccessMsg("");
            }}
            className={`py-2.5 rounded-full text-xs font-bold ${
              authTab === "login"
                ? "bg-[#B53D65] text-white"
                : "text-[#543D48]"
            }`}
          >
            Masuk (Login)
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab("register");
              setError("");
              setSuccessMsg("");
            }}
            className={`py-2.5 rounded-full text-xs font-bold ${
              authTab === "register"
                ? "bg-[#B53D65] text-white"
                : "text-[#543D48]"
            }`}
          >
            Daftar Kader Baru
          </button>
        </div>

        {/* Dropdown Pilih Posyandu Tugas (hanya ditampilkan saat pendaftaran Kader Baru) */}
        {authTab === "register" && (
          <div>
            <label
              htmlFor="auth-posyandu-select"
              className="block text-xs font-bold text-[#24151C] mb-1.5"
            >
              Pilih Posyandu Tugas
            </label>
            {isLoadingPosyandu ? (
              <div className="neu-inset rounded-2xl px-4 py-3 text-xs font-semibold text-[#6B535E]">
                Memuat daftar Posyandu aktif...
              </div>
            ) : posyanduError ? (
              <div className="p-3 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold">
                {posyanduError}
              </div>
            ) : (
              <select
                id="auth-posyandu-select"
                value={activePosyanduId}
                onChange={(e) => setSelectedPosyanduId(e.target.value)}
                className="w-full neu-inset rounded-2xl px-4 py-3 text-xs font-bold text-[#24151C] outline-none"
                required
              >
                {posyanduList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Kel. {p.kelurahan}, {p.city})
                  </option>
                ))}
              </select>
            )}
            <p className="text-[11px] text-[#6B535E] mt-1">
              Akun pendaftaran publik otomatis mendapat peran Kader yang terikat
              pada Posyandu pilihan ini.
            </p>
          </div>
        )}

        {authTab === "login" ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-bold text-[#24151C] mb-1.5"
              >
                Alamat Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@domain.id"
                className="w-full neu-inset rounded-2xl px-4 py-3 text-sm font-semibold text-[#24151C] outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="auth-pw"
                className="block text-xs font-bold text-[#24151C] mb-1.5"
              >
                Kata Sandi
              </label>
              <input
                id="auth-pw"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full neu-inset rounded-2xl px-4 py-3 text-sm font-semibold text-[#24151C] outline-none"
                required
              />
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold"
              >
                {error}
              </div>
            )}

            {successMsg && (
              <div className="p-3 rounded-2xl bg-[#E3F5EC] text-[#146E4B] text-xs font-semibold">
                {successMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full neu-btn-primary py-3.5 rounded-2xl text-sm font-bold text-white disabled:opacity-60"
            >
              {isSubmitting ? "Memverifikasi..." : "Masuk Sekarang"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-bold text-[#24151C] mb-1.5"
              >
                Nama Lengkap Kader
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Contoh: Ibu Ani Suryani"
                className="w-full neu-inset rounded-2xl px-4 py-3 text-sm font-semibold outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-bold text-[#24151C] mb-1.5"
              >
                Alamat Email
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="Contoh: kader.ani@posyandu.id"
                className="w-full neu-inset rounded-2xl px-4 py-3 text-sm font-semibold outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="reg-pw"
                className="block text-xs font-bold text-[#24151C] mb-1.5"
              >
                Kata Sandi
              </label>
              <input
                id="reg-pw"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="w-full neu-inset rounded-2xl px-4 py-3 text-sm font-semibold outline-none"
                required
              />
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold"
              >
                {error}
              </div>
            )}

            {successMsg && (
              <div className="p-3 rounded-2xl bg-[#E3F5EC] text-[#146E4B] text-xs font-semibold">
                {successMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || isLoadingPosyandu || !activePosyanduId}
              className="w-full neu-btn-primary py-3.5 rounded-2xl text-sm font-bold text-white disabled:opacity-60"
            >
              {isSubmitting ? "Mendaftarkan..." : "Daftarkan Akun Kader"}
            </button>
          </form>
        )}
      </div>

      {/* Catatan Keamanan Autentikasi Server-Side */}
      <div className="neu-surface-sm rounded-3xl p-5 flex items-start gap-3 text-xs text-[#543D48]">
        <ShieldCheck className="w-5 h-5 text-[#B53D65] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-[#24151C]">
            Autentikasi Terproteksi &amp; RBAC Server
          </p>
          <p className="leading-relaxed">
            Akses panel Kader dan Administrator Puskesmas diverifikasi oleh
            server menggunakan sesi terenkripsi. Untuk pengujian lokal, gunakan
            akun hasil <code>npm run db:seed</code> atau daftarkan akun Kader
            baru pada tab di atas.
          </p>
        </div>
      </div>
    </div>
  );
}
