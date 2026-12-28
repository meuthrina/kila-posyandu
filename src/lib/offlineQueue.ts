/**
 * Helper antrean sinkronisasi offline berbasis localStorage untuk halaman Sekali Catat Kader.
 * Acuan: docs/context/changelog-keputusan.md (ADR-006 — localStorage + sync queue pending/synced/failed),
 *        docs/context/audit-etika-AI.md (R3 — isolasi per akun/Posyandu & peringatan perangkat bersama),
 *        docs/context/arsitektur-db-api.md (Bagian 2C — idempotensi clientMutationId).
 */

import { randomUUID } from "node:crypto";

// Status siklus hidup tiap item draf kunjungan di antrean offline
export type OfflineVisitStatus = "pending" | "synced" | "failed";

// Payload kunjungan yang akan dikirim ke POST /api/kader/visits
export interface OfflineVisitPayload {
  childId: string;
  visitDate: string;
  ageMonths: number;
  weightKg: number;
  heightCm: number;
  headCircCm?: number | null;
  muacCm?: number | null;
  givenItems: string[];
  notes?: string | null;
}

// Struktur satu item antrean offline dengan clientMutationId unik untuk idempotensi server
export interface OfflineVisitQueueItem {
  clientMutationId: string;
  childMaskedName: string;
  payload: OfflineVisitPayload;
  status: OfflineVisitStatus;
  lastError: string | null;
  createdAt: string;
  syncedAt: string | null;
}

// Antarmuka penyimpanan minimal (kompatibel dengan window.localStorage & mock unit test)
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

// Mengambil referensi localStorage browser secara aman pada lingkungan client-side
function getDefaultStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// Menghasilkan UUID unik untuk clientMutationId (mendukung browser & Node runtime)
export function createClientMutationId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return randomUUID();
}

// Membangun key localStorage terisolasi per userId dan posyanduId agar draf tidak tertukar di perangkat bersama
export function getOfflineQueueKey(userId: string, posyanduId: string): string {
  return `kila_offline_visits_v1:${userId}:${posyanduId}`;
}

// Membaca seluruh daftar antrean offline untuk kombinasi userId & posyanduId
export function readOfflineQueue(
  userId: string,
  posyanduId: string,
  storage: StorageLike | null = getDefaultStorage()
): OfflineVisitQueueItem[] {
  if (!storage) return [];
  const raw = storage.getItem(getOfflineQueueKey(userId, posyanduId));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as OfflineVisitQueueItem[]) : [];
  } catch {
    return [];
  }
}

// Menulis ulang antrean offline ke localStorage secara aman
function writeOfflineQueue(
  userId: string,
  posyanduId: string,
  items: OfflineVisitQueueItem[],
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  storage.setItem(getOfflineQueueKey(userId, posyanduId), JSON.stringify(items));
}

// Menambahkan draf kunjungan ke antrean offline dengan deduplikasi berdasarkan clientMutationId
export function enqueueOfflineVisit(
  userId: string,
  posyanduId: string,
  input: {
    clientMutationId?: string;
    childMaskedName: string;
    payload: OfflineVisitPayload;
  },
  storage: StorageLike | null = getDefaultStorage()
): { item: OfflineVisitQueueItem; items: OfflineVisitQueueItem[]; deduplicated: boolean } {
  const existing = readOfflineQueue(userId, posyanduId, storage);
  const mutationId = input.clientMutationId ?? createClientMutationId();

  // Cegah duplikasi jika clientMutationId sudah tercatat di antrean
  const duplicate = existing.find((it) => it.clientMutationId === mutationId);
  if (duplicate) {
    return { item: duplicate, items: existing, deduplicated: true };
  }

  const newItem: OfflineVisitQueueItem = {
    clientMutationId: mutationId,
    childMaskedName: input.childMaskedName,
    payload: input.payload,
    status: "pending",
    lastError: null,
    createdAt: new Date().toISOString(),
    syncedAt: null,
  };

  const nextItems = [newItem, ...existing];
  writeOfflineQueue(userId, posyanduId, nextItems, storage);
  return { item: newItem, items: nextItems, deduplicated: false };
}

// Memperbarui status satu item antrean (pending -> synced atau failed)
export function updateOfflineVisitStatus(
  userId: string,
  posyanduId: string,
  clientMutationId: string,
  status: OfflineVisitStatus,
  lastError: string | null = null,
  storage: StorageLike | null = getDefaultStorage()
): OfflineVisitQueueItem[] {
  const existing = readOfflineQueue(userId, posyanduId, storage);
  const nextItems = existing.map((item) => {
    if (item.clientMutationId !== clientMutationId) return item;
    return {
      ...item,
      status,
      lastError: status === "failed" ? lastError : null,
      syncedAt: status === "synced" ? new Date().toISOString() : item.syncedAt,
    };
  });
  writeOfflineQueue(userId, posyanduId, nextItems, storage);
  return nextItems;
}

// Menghapus item yang sudah berstatus synced (direkomendasikan untuk kebersihan perangkat bersama)
export function clearSyncedVisits(
  userId: string,
  posyanduId: string,
  storage: StorageLike | null = getDefaultStorage()
): OfflineVisitQueueItem[] {
  const remaining = readOfflineQueue(userId, posyanduId, storage).filter(
    (item) => item.status !== "synced"
  );
  writeOfflineQueue(userId, posyanduId, remaining, storage);
  return remaining;
}

// Menghapus seluruh antrean lokal untuk akun & Posyandu tertentu
export function clearAllOfflineVisits(
  userId: string,
  posyanduId: string,
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  storage.removeItem(getOfflineQueueKey(userId, posyanduId));
}

// Menghitung jumlah item yang belum tersinkronisasi (pending atau failed)
export function countPendingVisits(
  userId: string,
  posyanduId: string,
  storage: StorageLike | null = getDefaultStorage()
): number {
  return readOfflineQueue(userId, posyanduId, storage).filter(
    (item) => item.status !== "synced"
  ).length;
}

// Menyinkronkan seluruh item pending/failed secara idempoten ke POST /api/kader/visits
export async function syncOfflineQueue(
  userId: string,
  posyanduId: string,
  options?: {
    storage?: StorageLike | null;
    fetchImpl?: typeof fetch;
  }
): Promise<{
  syncedCount: number;
  failedCount: number;
  items: OfflineVisitQueueItem[];
}> {
  const storage = options?.storage ?? getDefaultStorage();
  const fetchFn = options?.fetchImpl ?? fetch;
  const current = readOfflineQueue(userId, posyanduId, storage);
  const targets = current.filter((item) => item.status !== "synced");

  let syncedCount = 0;
  let failedCount = 0;

  for (const item of targets) {
    try {
      const res = await fetchFn("/api/kader/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...item.payload,
          clientMutationId: item.clientMutationId,
        }),
      });

      if (res.ok) {
        updateOfflineVisitStatus(
          userId,
          posyanduId,
          item.clientMutationId,
          "synced",
          null,
          storage
        );
        syncedCount += 1;
      } else {
        const errJson = (await res.json().catch(() => ({}))) as { error?: string };
        updateOfflineVisitStatus(
          userId,
          posyanduId,
          item.clientMutationId,
          "failed",
          errJson.error ?? `HTTP ${res.status}`,
          storage
        );
        failedCount += 1;
      }
    } catch {
      updateOfflineVisitStatus(
        userId,
        posyanduId,
        item.clientMutationId,
        "failed",
        "Koneksi terputus saat sinkronisasi.",
        storage
      );
      failedCount += 1;
    }
  }

  return {
    syncedCount,
    failedCount,
    items: readOfflineQueue(userId, posyanduId, storage),
  };
}
