"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useKila } from "@/context/KilaContext";

export default function LoginDaftarPage() {
  const router = useRouter();
  const { posyanduList, login, registerKader } = useKila();

  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [selectedPosyanduId, setSelectedPosyanduId] = useState<string>(
    posyanduList[0]?.id ?? "pos-melati-04"
  );

  // Form Login
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState<string>("");

  // Form Daftar Kader Baru
  const [regName, setRegName] = useState<string>("");
  const [regEmail, setRegEmail] = useState<string>("");
  const [regPassword, setRegPassword] = useState<string>("");

  const activePosyanduId = posyanduList.some((p) => p.id === selectedPosyanduId)
    ? selectedPosyanduId
    : (posyanduList[0]?.id ?? "pos-melati-04");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const result = login({
      username: email,
      password,
      posyanduId: activePosyanduId,
    });

    if (!result.ok || !result.user) {
      setError(
        result.error ??
          "Email/username atau kata sandi tidak valid. Gunakan akun demo di bawah."
      );
      return;
    }

    if (result.user.role === "admin") {
      router.push("/admin");
    } else {
      router.push("/kader/sekali-catat");
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const result = registerKader({
      name: regName,
      email: regEmail,
      password: regPassword,
    });
    if (!result.ok) {
      setError(result.error ?? "Gagal mendaftarkan akun kader.");
      return;
    }
    setEmail(regEmail.trim().toLowerCase());
    setPassword(regPassword);
    setRegName("");
    setRegEmail("");
    setRegPassword("");
    setAuthTab("login");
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

        {/* Dropdown Pilih Posyandu Tugas */}
        <div>
          <label
            htmlFor="auth-posyandu-select"
            className="block text-xs font-bold text-[#24151C] mb-1.5"
          >
            Pilih Posyandu Tugas (Kota Cilegon)
          </label>
          <select
            id="auth-posyandu-select"
            value={activePosyanduId}
            onChange={(e) => setSelectedPosyanduId(e.target.value)}
            className="w-full neu-inset rounded-2xl px-4 py-3 text-xs font-bold text-[#24151C] outline-none"
          >
            {posyanduList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.kelurahan})
              </option>
            ))}
          </select>
          <p className="text-[11px] text-[#6B535E] mt-1">
            *Untuk login Administrator Puskesmas, akses otomatis mencakup
            seluruh Posyandu.
          </p>
        </div>

        {authTab === "login" ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-bold text-[#24151C] mb-1.5"
              >
                Email / Username
              </label>
              <input
                id="auth-email"
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kader atau admin"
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full neu-inset rounded-2xl px-4 py-3 text-sm font-semibold text-[#24151C] outline-none"
                required
              />
            </div>

            {error && (
              <div className="p-3 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full neu-btn-primary py-3.5 rounded-2xl text-sm font-bold text-white"
            >
              Masuk Sekarang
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
                Email / Username Login
              </label>
              <input
                id="reg-email"
                type="text"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="Contoh: kader.ani"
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
                minLength={6}
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full neu-inset rounded-2xl px-4 py-3 text-sm font-semibold outline-none"
                required
              />
            </div>

            {error && (
              <div className="p-3 rounded-2xl bg-[#FCE8EE] text-[#A8244B] text-xs font-semibold">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full neu-btn-primary py-3.5 rounded-2xl text-sm font-bold text-white"
            >
              Daftarkan Akun Kader
            </button>
          </form>
        )}
      </div>

      {/* Akun Demo 1-Klik (Prototipe v1) */}
      <div className="neu-surface-sm rounded-3xl p-5 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[#B53D65]">
          Akun Demo 1-Klik (Prototipe v1)
        </p>
        <div className="space-y-2.5">
          <div className="neu-inset rounded-2xl p-3 flex items-center justify-between gap-2">
            <div className="text-xs">
              <p className="font-bold text-[#24151C]">Kader Posyandu</p>
              <p className="text-[#543D48]">
                <code>kader</code> / <code>kader123</code>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAuthTab("login");
                setEmail("kader");
                setPassword("kader123");
                setError("");
              }}
              className="neu-btn px-3.5 py-2 rounded-xl text-xs font-bold text-[#B53D65]"
            >
              Isi Kader
            </button>
          </div>

          <div className="neu-inset rounded-2xl p-3 flex items-center justify-between gap-2">
            <div className="text-xs">
              <p className="font-bold text-[#24151C]">
                Administrator / Mitra Puskesmas
              </p>
              <p className="text-[#543D48]">
                <code>admin</code> / <code>admin123</code>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAuthTab("login");
                setEmail("admin");
                setPassword("admin123");
                setError("");
              }}
              className="neu-btn px-3.5 py-2 rounded-xl text-xs font-bold text-[#B53D65]"
            >
              Isi Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
