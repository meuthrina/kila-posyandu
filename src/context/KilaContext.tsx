"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  computeWhoAssessment,
  maskChildName,
  type ChildGender,
  type WhoStandardsConfig,
} from "@/lib/whoCalculator";
import {
  INITIAL_CHILDREN,
  INITIAL_HOW_IT_WORKS,
  INITIAL_LITERACY_ARTICLES,
  INITIAL_MASTER_STOCK_CATALOG,
  INITIAL_POSYANDU_LIST,
  INITIAL_POSYANDU_STOCKS,
  INITIAL_SCHEDULES,
  INITIAL_SOCIAL_IMPACT_METRICS,
  INITIAL_WHO_STANDARDS,
  type ChildRecord,
  type HowItWorksStep,
  type LiteracyArticle,
  type MasterStockItem,
  type PosyanduItem,
  type PosyanduScheduleItem,
  type PosyanduStockItem,
  type SocialImpactMetrics,
  type StockCategory,
} from "@/data/mockKila";

// ============================================================================
// PERINGATAN KEAMANAN — AUTENTIKASI DEMO HARDCODED SEMENTARA (PROTOTIPE V1)
// ============================================================================
// Kredensial di bawah ini di-hardcode SEMENTARA khusus untuk simulasi akademik
// & demonstrasi RBAC prototipe KILA v1 (Kader Posyandu vs Administrator Puskesmas).
// JANGAN gunakan mekanisme autentikasi client-side hardcoded ini di produksi;
// pada rilis produksi wajib diganti dengan autentikasi server-side terenkripsi.
// ============================================================================

export interface KaderAccountRecord {
  email: string;
  password: string;
  name: string;
}

const DEMO_ADMIN_CREDENTIAL = {
  username: "admin",
  password: "admin123",
  name: "Administrator Puskesmas",
} as const;

const INITIAL_DEMO_KADER_ACCOUNTS: KaderAccountRecord[] = [
  {
    email: "kader",
    password: "kader123",
    name: "Ibu Sari Lestari",
  },
];

const STORAGE_KEYS = {
  OFFLINE_DRAFTS: "kila_blush_offline_drafts",
  AUTH_USER: "kila_blush_session_user_v1",
  KADER_ACCOUNTS: "kila_blush_kader_accounts_v1",
} as const;

export type UserRole = "kader" | "admin";

export interface KilaUser {
  role: UserRole;
  name: string;
  email: string;
  posyanduId?: string;
  posyanduName?: string;
}

export type ToastType = "success" | "warning" | "info";

export interface ToastMessage {
  id: number;
  message: string;
  type: ToastType;
}

export interface SekaliCatatPayload {
  childId: string;
  date?: string;
  shortDate?: string;
  bb: number;
  tb: number;
  lila: number;
  lk: number;
  given: string[];
}

export interface OfflineDraftItem extends SekaliCatatPayload {
  draftId: number;
  savedAt: string;
}

export interface NewChildPayload {
  posyanduId: string;
  fullName: string;
  gender: ChildGender;
  ageMonths: number;
  dob?: string;
  parentName: string;
  phone: string;
  addressRtRw: string;
  measureDate?: string;
}

export interface KilaContextValue {
  // Auth & RBAC
  currentUser: KilaUser | null;
  kaderAccounts: KaderAccountRecord[];
  login: (params: {
    username: string;
    password: string;
    posyanduId?: string;
  }) => { ok: boolean; user?: KilaUser; error?: string };
  registerKader: (params: {
    name: string;
    email: string;
    password: string;
  }) => { ok: boolean; error?: string };
  logout: () => void;

  // Master & Operational Shared State
  posyanduList: PosyanduItem[];
  setPosyanduList: React.Dispatch<React.SetStateAction<PosyanduItem[]>>;
  masterStockCatalog: MasterStockItem[];
  setMasterStockCatalog: React.Dispatch<React.SetStateAction<MasterStockItem[]>>;
  posyanduStocks: PosyanduStockItem[];
  setPosyanduStocks: React.Dispatch<React.SetStateAction<PosyanduStockItem[]>>;
  schedules: PosyanduScheduleItem[];
  setSchedules: React.Dispatch<React.SetStateAction<PosyanduScheduleItem[]>>;
  childrenData: ChildRecord[];
  setChildrenData: React.Dispatch<React.SetStateAction<ChildRecord[]>>;
  articles: LiteracyArticle[];
  setArticles: React.Dispatch<React.SetStateAction<LiteracyArticle[]>>;
  howItWorks: HowItWorksStep[];
  setHowItWorks: React.Dispatch<React.SetStateAction<HowItWorksStep[]>>;
  whoStandards: WhoStandardsConfig;
  setWhoStandards: React.Dispatch<React.SetStateAction<WhoStandardsConfig>>;
  socialImpactMetrics: SocialImpactMetrics;
  setSocialImpactMetrics: React.Dispatch<React.SetStateAction<SocialImpactMetrics>>;

  // KMS Digital & Sekali Catat State
  activeChildId: string;
  setActiveChildId: React.Dispatch<React.SetStateAction<string>>;
  verifiedParentPhone: string | null;
  setVerifiedParentPhone: React.Dispatch<React.SetStateAction<string | null>>;
  isOffline: boolean;
  setIsOffline: React.Dispatch<React.SetStateAction<boolean>>;
  offlineDrafts: OfflineDraftItem[];
  lastDraftTime: string;

  // Domain Actions (Synchronized across Public, Kader & Admin CMS)
  saveSekaliCatat: (payload: SekaliCatatPayload) => void;
  syncOfflineDrafts: () => void;
  addChild: (payload: NewChildPayload) => ChildRecord;
  toggleChildReferral: (childId: string) => void;
  addOrTopUpPosyanduStock: (params: {
    posyanduId: string;
    masterId: string;
    addedQty: number;
  }) => void;
  adjustPosyanduStock: (stockId: string, delta: number) => void;
  addSchedule: (
    payload: Omit<PosyanduScheduleItem, "id" | "status"> & {
      status?: PosyanduScheduleItem["status"];
    }
  ) => void;
  updateSchedule: (id: string, patch: Partial<PosyanduScheduleItem>) => void;
  deleteSchedule: (id: string) => void;

  // Admin CMS CRUD Helpers
  addPosyandu: (payload: {
    name: string;
    kelurahan: string;
    address: string;
    leadKader: string;
  }) => void;
  updatePosyandu: (id: string, patch: Partial<PosyanduItem>) => void;
  deletePosyandu: (id: string) => void;
  addMasterStock: (payload: {
    code: string;
    name: string;
    unit: string;
    targetAge: string;
    category: StockCategory;
  }) => void;
  updateMasterStock: (id: string, patch: Partial<MasterStockItem>) => void;
  deleteMasterStock: (id: string) => void;
  addArticle: (payload: {
    title: string;
    category: string;
    summary?: string;
    bodyText: string;
  }) => void;
  updateArticle: (id: string, patch: Partial<LiteracyArticle>) => void;
  toggleArticlePublish: (id: string) => void;
  deleteArticle: (id: string) => void;
  updateHowItWorksStep: (
    id: string,
    field: keyof Omit<HowItWorksStep, "id">,
    value: string
  ) => void;
  addHowItWorksStep: (payload: Omit<HowItWorksStep, "id">) => void;
  deleteHowItWorksStep: (id: string) => void;
  updateWhoStandards: (patch: Partial<WhoStandardsConfig>) => void;

  // Toast Feedback
  toast: ToastMessage | null;
  showToast: (message: string, type?: ToastType) => void;
  dismissToast: () => void;
}

const KilaContext = createContext<KilaContextValue | null>(null);

function getNowWibString(): string {
  return (
    new Date()
      .toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
      .replace(":", ".") + " WIB"
  );
}

interface ExternalLocalStore<T> {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => T;
  getServerSnapshot: () => T;
  setValue: (updater: T | ((prev: T) => T)) => void;
}

function createLocalStorageStore<T>(
  key: string,
  initialValue: T
): ExternalLocalStore<T> {
  let cachedRaw: string | null = null;
  let cachedValue: T = initialValue;
  const listeners = new Set<() => void>();

  const getSnapshot = (): T => {
    if (typeof window === "undefined") return initialValue;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) {
        cachedRaw = null;
        cachedValue = initialValue;
        return initialValue;
      }
      if (raw !== cachedRaw) {
        cachedRaw = raw;
        cachedValue = JSON.parse(raw) as T;
      }
      return cachedValue;
    } catch {
      return cachedValue;
    }
  };

  const getServerSnapshot = (): T => initialValue;

  const setValue = (updater: T | ((prev: T) => T)) => {
    const prev = getSnapshot();
    const next =
      typeof updater === "function"
        ? (updater as (p: T) => T)(prev)
        : updater;
    cachedValue = next;
    if (typeof window !== "undefined") {
      try {
        if (next === null) {
          window.localStorage.removeItem(key);
          cachedRaw = null;
        } else {
          const serialized = JSON.stringify(next);
          window.localStorage.setItem(key, serialized);
          cachedRaw = serialized;
        }
      } catch {
        // Abaikan error kuota / mode privat browser
      }
    }
    listeners.forEach((listener) => listener());
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const handleStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) {
        listener();
      }
    };
    if (typeof window !== "undefined") {
      window.addEventListener("storage", handleStorage);
    }
    return () => {
      listeners.delete(listener);
      if (typeof window !== "undefined") {
        window.removeEventListener("storage", handleStorage);
      }
    };
  };

  return { subscribe, getSnapshot, getServerSnapshot, setValue };
}

const EMPTY_OFFLINE_DRAFTS: OfflineDraftItem[] = [];

const authUserStore = createLocalStorageStore<KilaUser | null>(
  STORAGE_KEYS.AUTH_USER,
  null
);
const setCurrentUser = authUserStore.setValue;

const kaderAccountsStore = createLocalStorageStore<KaderAccountRecord[]>(
  STORAGE_KEYS.KADER_ACCOUNTS,
  INITIAL_DEMO_KADER_ACCOUNTS
);
const setKaderAccounts = kaderAccountsStore.setValue;

const offlineDraftsStore = createLocalStorageStore<OfflineDraftItem[]>(
  STORAGE_KEYS.OFFLINE_DRAFTS,
  EMPTY_OFFLINE_DRAFTS
);
const setOfflineDrafts = offlineDraftsStore.setValue;

export function KilaProvider({ children }: { children: React.ReactNode }) {
  const currentUser = useSyncExternalStore(
    authUserStore.subscribe,
    authUserStore.getSnapshot,
    authUserStore.getServerSnapshot
  );

  const kaderAccounts = useSyncExternalStore(
    kaderAccountsStore.subscribe,
    kaderAccountsStore.getSnapshot,
    kaderAccountsStore.getServerSnapshot
  );

  // Master & Operational Shared State
  const [posyanduList, setPosyanduList] = useState<PosyanduItem[]>(INITIAL_POSYANDU_LIST);
  const [masterStockCatalog, setMasterStockCatalog] = useState<MasterStockItem[]>(
    INITIAL_MASTER_STOCK_CATALOG
  );
  const [posyanduStocks, setPosyanduStocks] = useState<PosyanduStockItem[]>(
    INITIAL_POSYANDU_STOCKS
  );
  const [schedules, setSchedules] = useState<PosyanduScheduleItem[]>(INITIAL_SCHEDULES);
  const [childrenData, setChildrenData] = useState<ChildRecord[]>(INITIAL_CHILDREN);
  const [articles, setArticles] = useState<LiteracyArticle[]>(INITIAL_LITERACY_ARTICLES);
  const [howItWorks, setHowItWorks] = useState<HowItWorksStep[]>(INITIAL_HOW_IT_WORKS);
  const [whoStandards, setWhoStandards] = useState<WhoStandardsConfig>(INITIAL_WHO_STANDARDS);
  const [socialImpactMetrics, setSocialImpactMetrics] = useState<SocialImpactMetrics>(
    INITIAL_SOCIAL_IMPACT_METRICS
  );

  // Active KMS & Offline Draft Simulation (tersimpan di localStorage)
  const [activeChildId, setActiveChildId] = useState<string>("KMS-04-001");
  const [verifiedParentPhone, setVerifiedParentPhone] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const offlineDrafts = useSyncExternalStore(
    offlineDraftsStore.subscribe,
    offlineDraftsStore.getSnapshot,
    offlineDraftsStore.getServerSnapshot
  );
  const [lastDraftTime, setLastDraftTime] = useState<string>("09.12 WIB");

  // Toast Feedback
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((message: string, type: ToastType = "success") => {
    setToast({ id: Date.now(), message, type });
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5500);
    return () => clearTimeout(timer);
  }, [toast]);

  // ==========================================================================
  // AUTENTIKASI RBAC DEMO (PROTOTIPE V1 — HARDCODED SEMENTARA)
  // ==========================================================================
  const login = useCallback(
    ({
      username,
      password,
      posyanduId,
    }: {
      username: string;
      password: string;
      posyanduId?: string;
    }) => {
      const normEmail = username.trim().toLowerCase();

      // 1. Cek akun demo Administrator Puskesmas (hardcoded prototipe v1: admin / admin123)
      if (
        normEmail === DEMO_ADMIN_CREDENTIAL.username &&
        password === DEMO_ADMIN_CREDENTIAL.password
      ) {
        const adminUser: KilaUser = {
          role: "admin",
          name: DEMO_ADMIN_CREDENTIAL.name,
          email: DEMO_ADMIN_CREDENTIAL.username,
        };
        setCurrentUser(adminUser);
        showToast("Selamat datang di Dashboard CMS Administrator Puskesmas.", "success");
        return { ok: true, user: adminUser };
      }

      // 2. Cek akun Kader Posyandu (hardcoded prototipe v1: kader / kader123 + akun daftar baru)
      const matchedKader = kaderAccounts.find(
        (k) => k.email.toLowerCase() === normEmail && k.password === password
      );

      if (matchedKader) {
        const selectedPos =
          posyanduList.find((p) => p.id === posyanduId) || posyanduList[0];
        const kaderUser: KilaUser = {
          role: "kader",
          name: matchedKader.name,
          email: matchedKader.email,
          posyanduId: selectedPos?.id,
          posyanduName: selectedPos?.name,
        };
        setCurrentUser(kaderUser);
        showToast(
          `Selamat bertugas, ${kaderUser.name} (${kaderUser.posyanduName}).`,
          "success"
        );
        return { ok: true, user: kaderUser };
      }

      return {
        ok: false,
        error: "Email/username atau kata sandi tidak valid. Gunakan akun demo di bawah.",
      };
    },
    [kaderAccounts, posyanduList, showToast]
  );

  const registerKader = useCallback(
    ({ name, email, password }: { name: string; email: string; password: string }) => {
      const cleanName = name.trim();
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanName || !cleanEmail || !password.trim()) {
        return { ok: false, error: "Seluruh kolom pendaftaran wajib diisi." };
      }
      const exists =
        cleanEmail === DEMO_ADMIN_CREDENTIAL.username ||
        kaderAccounts.some((k) => k.email.toLowerCase() === cleanEmail);
      if (exists) {
        return { ok: false, error: "Email/username sudah terdaftar." };
      }
      const newAcc: KaderAccountRecord = {
        name: cleanName,
        email: cleanEmail,
        password,
      };
      setKaderAccounts((prev) => [...prev, newAcc]);
      showToast(`Akun kader ${newAcc.name} berhasil dibuat. Silakan masuk.`, "success");
      return { ok: true };
    },
    [kaderAccounts, showToast]
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
    showToast("Anda telah keluar dari sesi.", "info");
  }, [showToast]);

  // ==========================================================================
  // OPERASIONAL KADER: SEKALI CATAT, MODE OFFLINE, BALITA, STOK, & JADWAL
  // ==========================================================================
  const commitVisitRecord = useCallback(
    (payload: SekaliCatatPayload) => {
      const { childId, date, shortDate, bb, tb, lila, lk, given } = payload;
      const nowWib = getNowWibString();

      setChildrenData((prev) =>
        prev.map((c) => {
          if (c.id !== childId) return c;
          const assessment = computeWhoAssessment({
            ageMonths: c.ageMonths,
            gender: c.gender,
            bb,
            tb,
            standards: whoStandards,
          });
          const visitDate = date || "7 November 2026";
          const newVisit = {
            id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            date: visitDate,
            shortDate: shortDate || "07 Nov 2026",
            ageMonths: c.ageMonths,
            bb,
            tb,
            lila,
            lk,
            given,
            status: assessment.overallStatus,
          };
          const filtered = c.visits.filter((v) => v.date !== newVisit.date);
          return { ...c, visits: [newVisit, ...filtered] };
        })
      );

      // Kurangi stok Posyandu otomatis bila ada vaksin/vitamin yang diberikan
      if (given && given.length > 0 && currentUser?.posyanduId) {
        setPosyanduStocks((prev) =>
          prev.map((st) => {
            if (st.posyanduId !== currentUser.posyanduId) return st;
            const master = masterStockCatalog.find((m) => m.id === st.masterId);
            if (master && given.includes(master.name)) {
              return {
                ...st,
                count: Math.max(0, st.count - 1),
                updatedAt: nowWib,
              };
            }
            return st;
          })
        );
      }
    },
    [whoStandards, currentUser, masterStockCatalog]
  );

  const saveSekaliCatat = useCallback(
    (payload: SekaliCatatPayload) => {
      const nowStr = getNowWibString();
      setLastDraftTime(nowStr);

      if (isOffline) {
        setOfflineDrafts((prev) => [
          ...prev,
          { ...payload, savedAt: nowStr, draftId: Date.now() },
        ]);
        showToast("Mode Offline: Catatan disimpan di draf lokal perangkat.", "warning");
        return;
      }

      commitVisitRecord(payload);
      showToast(
        "Catatan tersimpan! KMS Digital & Rekap Posyandu diperbarui otomatis.",
        "success"
      );
    },
    [isOffline, commitVisitRecord, showToast]
  );

  const syncOfflineDrafts = useCallback(() => {
    if (offlineDrafts.length === 0) return;
    offlineDrafts.forEach((draft) => commitVisitRecord(draft));
    const total = offlineDrafts.length;
    setOfflineDrafts([]);
    showToast(`${total} draf luring berhasil disinkronkan.`, "success");
  }, [offlineDrafts, commitVisitRecord, showToast]);

  const addChild = useCallback(
    (payload: NewChildPayload) => {
      const nextNum = String(childrenData.length + 1).padStart(3, "0");
      const suffix = payload.posyanduId.slice(-2).replace(/\D/g, "") || "04";
      const newId = `KMS-${suffix.padStart(2, "0")}-${nextNum}`;
      const masked = maskChildName(payload.fullName);
      const ageNum = Number(payload.ageMonths);

      const initialAssessment = computeWhoAssessment({
        ageMonths: ageNum,
        gender: payload.gender,
        bb: 7.5,
        tb: 67.0,
        standards: whoStandards,
      });

      const newChild: ChildRecord = {
        id: newId,
        posyanduId: payload.posyanduId,
        maskedName: masked,
        parentName: payload.parentName.trim() || "Orang Tua Terdaftar",
        gender: payload.gender,
        ageMonths: ageNum,
        dob: payload.dob || "15 Juni 2026",
        phone: payload.phone.replace(/\D/g, ""),
        addressRtRw: payload.addressRtRw,
        nextControl: "5 Desember 2026",
        allergies: "Belum ada catatan alergi.",
        referred: false,
        visits: [
          {
            id: `v-init-${Date.now()}`,
            date: payload.measureDate || "7 November 2026",
            shortDate: "07 Nov 2026",
            ageMonths: ageNum,
            bb: 7.5,
            tb: 67.0,
            lila: 13.8,
            lk: 43.5,
            given: [],
            status: initialAssessment.overallStatus,
          },
        ],
      };

      setChildrenData((prev) => [newChild, ...prev]);
      setActiveChildId(newId);
      showToast(`${masked} (${newId}) berhasil ditambahkan dan terpilih di form.`, "success");
      return newChild;
    },
    [childrenData.length, whoStandards, showToast]
  );

  const toggleChildReferral = useCallback(
    (childId: string) => {
      setChildrenData((prev) =>
        prev.map((c) => (c.id === childId ? { ...c, referred: !c.referred } : c))
      );
      showToast("Status tindak lanjut rujukan Puskesmas diperbarui.", "success");
    },
    [showToast]
  );

  const addOrTopUpPosyanduStock = useCallback(
    ({
      posyanduId,
      masterId,
      addedQty,
    }: {
      posyanduId: string;
      masterId: string;
      addedQty: number;
    }) => {
      if (!masterId || addedQty <= 0) return;
      const masterItem = masterStockCatalog.find((m) => m.id === masterId);
      const posItem = posyanduList.find((p) => p.id === posyanduId);
      const nowStr = getNowWibString();

      setPosyanduStocks((prev) => {
        const existing = prev.find(
          (s) => s.posyanduId === posyanduId && s.masterId === masterId
        );
        if (existing) {
          return prev.map((s) =>
            s.id === existing.id
              ? { ...s, count: s.count + Number(addedQty), updatedAt: nowStr }
              : s
          );
        }
        return [
          ...prev,
          {
            id: `stk-${Date.now()}`,
            posyanduId,
            masterId,
            count: Number(addedQty),
            updatedAt: nowStr,
          },
        ];
      });

      showToast(
        `Stok ${masterItem?.name ?? "item"} (+${addedQty} ${masterItem?.unit ?? "unit"}) berhasil ditambahkan ke ${posItem?.name ?? "Posyandu"}.`,
        "success"
      );
    },
    [masterStockCatalog, posyanduList, showToast]
  );

  const adjustPosyanduStock = useCallback((stockId: string, delta: number) => {
    const nowStr = getNowWibString();
    setPosyanduStocks((prev) =>
      prev.map((s) =>
        s.id === stockId
          ? { ...s, count: Math.max(0, s.count + delta), updatedAt: nowStr }
          : s
      )
    );
  }, []);

  const addSchedule = useCallback(
    (
      payload: Omit<PosyanduScheduleItem, "id" | "status"> & {
        status?: PosyanduScheduleItem["status"];
      }
    ) => {
      const newSchedule: PosyanduScheduleItem = {
        ...payload,
        id: `sch-${Date.now()}`,
        status: payload.status ?? "Terjadwal",
      };
      setSchedules((prev) => [...prev, newSchedule]);
      showToast(
        `Jadwal "${newSchedule.title}" pada ${newSchedule.dateISO} berhasil diterbitkan.`,
        "success"
      );
    },
    [showToast]
  );

  const updateSchedule = useCallback(
    (id: string, patch: Partial<PosyanduScheduleItem>) => {
      setSchedules((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
      showToast("Jadwal kegiatan berhasil diperbarui.", "success");
    },
    [showToast]
  );

  const deleteSchedule = useCallback(
    (id: string) => {
      setSchedules((prev) => prev.filter((s) => s.id !== id));
      showToast("Jadwal kegiatan dihapus.", "info");
    },
    [showToast]
  );

  // ==========================================================================
  // CRUD CMS ADMINISTRATOR PUSKESMAS
  // ==========================================================================
  const addPosyandu = useCallback(
    (payload: {
      name: string;
      kelurahan: string;
      address: string;
      leadKader: string;
    }) => {
      if (!payload.name.trim()) return;
      const newPos: PosyanduItem = {
        id: `pos-${Date.now()}`,
        name: payload.name.trim(),
        kelurahan: payload.kelurahan.trim() || "Kota Cilegon",
        address: payload.address.trim() || "Balai Warga Kota Cilegon",
        leadKader: payload.leadKader.trim() || "Kader Koordinator",
        activeChildrenCount: 0,
        status: "Aktif",
      };
      setPosyanduList((prev) => [...prev, newPos]);
      showToast(
        `${newPos.name} ditambahkan ke sistem & dropdown Login Kader.`,
        "success"
      );
    },
    [showToast]
  );

  const updatePosyandu = useCallback(
    (id: string, patch: Partial<PosyanduItem>) => {
      setPosyanduList((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
      showToast("Data Posyandu berhasil diperbarui.", "success");
    },
    [showToast]
  );

  const deletePosyandu = useCallback(
    (id: string) => {
      setPosyanduList((prev) => prev.filter((p) => p.id !== id));
      showToast("Data Posyandu dihapus.", "info");
    },
    [showToast]
  );

  const addMasterStock = useCallback(
    (payload: {
      code: string;
      name: string;
      unit: string;
      targetAge: string;
      category: StockCategory;
    }) => {
      if (!payload.name.trim()) return;
      const newMaster: MasterStockItem = {
        id: `mst-${Date.now()}`,
        code:
          payload.code.trim().toUpperCase() ||
          `VAC-${masterStockCatalog.length + 1}`,
        name: payload.name.trim(),
        unit: payload.unit || "dosis",
        targetAge: payload.targetAge.trim() || "Semua Usia Balita",
        category: payload.category,
      };
      setMasterStockCatalog((prev) => [...prev, newMaster]);
      showToast(
        `Jenis "${newMaster.name}" ditambahkan ke Master Katalog & dropdown Kader.`,
        "success"
      );
    },
    [masterStockCatalog.length, showToast]
  );

  const updateMasterStock = useCallback(
    (id: string, patch: Partial<MasterStockItem>) => {
      setMasterStockCatalog((prev) =>
        prev.map((m) => (m.id === id ? { ...m, ...patch } : m))
      );
      showToast("Item Master Katalog berhasil diperbarui.", "success");
    },
    [showToast]
  );

  const deleteMasterStock = useCallback(
    (id: string) => {
      setMasterStockCatalog((prev) => prev.filter((m) => m.id !== id));
      showToast("Item dihapus dari Master Katalog.", "info");
    },
    [showToast]
  );

  const addArticle = useCallback(
    (payload: {
      title: string;
      category: string;
      summary?: string;
      bodyText: string;
    }) => {
      if (!payload.title.trim() || !payload.bodyText.trim()) return;
      const paragraphs = payload.bodyText.split("\n").map((p) => p.trim()).filter(Boolean);
      const wordCount = payload.bodyText.trim().split(/\s+/).length;
      const estMin = Math.max(2, Math.ceil(wordCount / 130));
      const newArt: LiteracyArticle = {
        id: `art-${Date.now()}`,
        category: payload.category,
        readTime: `${estMin} mnt baca`,
        date: "15 Des 2026",
        published: true,
        title: payload.title.trim(),
        summary:
          payload.summary?.trim() ||
          payload.bodyText.trim().slice(0, 110) + "...",
        content: paragraphs,
      };
      setArticles((prev) => [newArt, ...prev]);
      showToast(
        "Artikel literasi baru berhasil diterbitkan ke halaman publik.",
        "success"
      );
    },
    [showToast]
  );

  const updateArticle = useCallback(
    (id: string, patch: Partial<LiteracyArticle>) => {
      setArticles((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
      showToast("Artikel literasi berhasil diperbarui.", "success");
    },
    [showToast]
  );

  const toggleArticlePublish = useCallback(
    (id: string) => {
      setArticles((prev) =>
        prev.map((a) => (a.id === id ? { ...a, published: !a.published } : a))
      );
      showToast("Status publikasi artikel diperbarui.", "info");
    },
    [showToast]
  );

  const deleteArticle = useCallback(
    (id: string) => {
      setArticles((prev) => prev.filter((a) => a.id !== id));
      showToast("Artikel dihapus.", "info");
    },
    [showToast]
  );

  const updateHowItWorksStep = useCallback(
    (id: string, field: keyof Omit<HowItWorksStep, "id">, value: string) => {
      setHowItWorks((prev) =>
        prev.map((step) => (step.id === id ? { ...step, [field]: value } : step))
      );
    },
    []
  );

  const addHowItWorksStep = useCallback(
    (payload: Omit<HowItWorksStep, "id">) => {
      setHowItWorks((prev) => [...prev, { ...payload, id: `hiw-${Date.now()}` }]);
      showToast("Tahapan Cara Kerja baru ditambahkan.", "success");
    },
    [showToast]
  );

  const deleteHowItWorksStep = useCallback(
    (id: string) => {
      setHowItWorks((prev) => prev.filter((s) => s.id !== id));
      showToast("Tahapan Cara Kerja dihapus.", "info");
    },
    [showToast]
  );

  const updateWhoStandards = useCallback(
    (patch: Partial<WhoStandardsConfig>) => {
      setWhoStandards((prev) => ({ ...prev, ...patch }));
      showToast(
        "Parameter Standar Penilaian Gizi WHO & Disclaimer Klinis diperbarui.",
        "success"
      );
    },
    [showToast]
  );

  const value = useMemo<KilaContextValue>(
    () => ({
      currentUser,
      kaderAccounts,
      login,
      registerKader,
      logout,
      posyanduList,
      setPosyanduList,
      masterStockCatalog,
      setMasterStockCatalog,
      posyanduStocks,
      setPosyanduStocks,
      schedules,
      setSchedules,
      childrenData,
      setChildrenData,
      articles,
      setArticles,
      howItWorks,
      setHowItWorks,
      whoStandards,
      setWhoStandards,
      socialImpactMetrics,
      setSocialImpactMetrics,
      activeChildId,
      setActiveChildId,
      verifiedParentPhone,
      setVerifiedParentPhone,
      isOffline,
      setIsOffline,
      offlineDrafts,
      lastDraftTime,
      saveSekaliCatat,
      syncOfflineDrafts,
      addChild,
      toggleChildReferral,
      addOrTopUpPosyanduStock,
      adjustPosyanduStock,
      addSchedule,
      updateSchedule,
      deleteSchedule,
      addPosyandu,
      updatePosyandu,
      deletePosyandu,
      addMasterStock,
      updateMasterStock,
      deleteMasterStock,
      addArticle,
      updateArticle,
      toggleArticlePublish,
      deleteArticle,
      updateHowItWorksStep,
      addHowItWorksStep,
      deleteHowItWorksStep,
      updateWhoStandards,
      toast,
      showToast,
      dismissToast,
    }),
    [
      currentUser,
      kaderAccounts,
      login,
      registerKader,
      logout,
      posyanduList,
      masterStockCatalog,
      posyanduStocks,
      schedules,
      childrenData,
      articles,
      howItWorks,
      whoStandards,
      socialImpactMetrics,
      activeChildId,
      verifiedParentPhone,
      isOffline,
      offlineDrafts,
      lastDraftTime,
      saveSekaliCatat,
      syncOfflineDrafts,
      addChild,
      toggleChildReferral,
      addOrTopUpPosyanduStock,
      adjustPosyanduStock,
      addSchedule,
      updateSchedule,
      deleteSchedule,
      addPosyandu,
      updatePosyandu,
      deletePosyandu,
      addMasterStock,
      updateMasterStock,
      deleteMasterStock,
      addArticle,
      updateArticle,
      toggleArticlePublish,
      deleteArticle,
      updateHowItWorksStep,
      addHowItWorksStep,
      deleteHowItWorksStep,
      updateWhoStandards,
      toast,
      showToast,
      dismissToast,
    ]
  );

  return <KilaContext.Provider value={value}>{children}</KilaContext.Provider>;
}

export function useKila(): KilaContextValue {
  const ctx = useContext(KilaContext);
  if (!ctx) {
    throw new Error("useKila harus digunakan di dalam <KilaProvider>");
  }
  return ctx;
}
