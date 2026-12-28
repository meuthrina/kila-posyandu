/**
 * Unit test Vitest untuk helper antrean sinkronisasi offline (`src/lib/offlineQueue.ts`).
 * Acuan: docs/context/changelog-keputusan.md (ADR-006) & docs/context/audit-etika-AI.md (R3 perangkat bersama).
 */

import { describe, expect, it } from "vitest";
import {
  clearSyncedVisits,
  countPendingVisits,
  enqueueOfflineVisit,
  getOfflineQueueKey,
  readOfflineQueue,
  syncOfflineQueue,
  updateOfflineVisitStatus,
  type StorageLike,
} from "./offlineQueue";

// Membuat mock localStorage berbasis Map untuk pengujian deterministik di Node
function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

// Payload kunjungan contoh untuk pengujian antrean offline
const SAMPLE_PAYLOAD = {
  childId: "child-001",
  visitDate: "2026-12-28T02:00:00.000Z",
  ageMonths: 12,
  weightKg: 9.5,
  heightCm: 75.2,
  headCircCm: 46.0,
  muacCm: 14.2,
  givenItems: ["Polio Tetes (bOPV)"],
  notes: "Kunjungan rutin",
};

describe("offlineQueue — enqueue, deduplikasi, isolasi perangkat bersama, & sync", () => {
  // Menguji isolasi key localStorage per kombinasi userId dan posyanduId
  it("mengisolasi antrean berdasarkan kombinasi userId dan posyanduId", () => {
    const storage = createMemoryStorage();
    expect(getOfflineQueueKey("u1", "p1")).not.toBe(getOfflineQueueKey("u2", "p1"));

    enqueueOfflineVisit(
      "u1",
      "p1",
      { childMaskedName: "Ananda R***", payload: SAMPLE_PAYLOAD },
      storage
    );

    expect(readOfflineQueue("u1", "p1", storage)).toHaveLength(1);
    expect(readOfflineQueue("u2", "p1", storage)).toHaveLength(0);
    expect(readOfflineQueue("u1", "p2", storage)).toHaveLength(0);
  });

  // Menguji deduplikasi berdasarkan clientMutationId agar tidak terjadi duplikasi saat retry
  it("melakukan deduplikasi item berdasarkan clientMutationId", () => {
    const storage = createMemoryStorage();
    const first = enqueueOfflineVisit(
      "u1",
      "p1",
      {
        clientMutationId: "mut-fixed-1",
        childMaskedName: "Ananda R***",
        payload: SAMPLE_PAYLOAD,
      },
      storage
    );
    const second = enqueueOfflineVisit(
      "u1",
      "p1",
      {
        clientMutationId: "mut-fixed-1",
        childMaskedName: "Ananda R***",
        payload: SAMPLE_PAYLOAD,
      },
      storage
    );

    expect(first.deduplicated).toBe(false);
    expect(second.deduplicated).toBe(true);
    expect(readOfflineQueue("u1", "p1", storage)).toHaveLength(1);
  });

  // Menguji transisi status pending -> synced / failed dan pembersihan item synced
  it("mengubah status pending -> synced/failed dan menghapus hanya item synced", () => {
    const storage = createMemoryStorage();
    enqueueOfflineVisit(
      "u1",
      "p1",
      { clientMutationId: "m-1", childMaskedName: "Ananda A***", payload: SAMPLE_PAYLOAD },
      storage
    );
    enqueueOfflineVisit(
      "u1",
      "p1",
      { clientMutationId: "m-2", childMaskedName: "Ananda B***", payload: SAMPLE_PAYLOAD },
      storage
    );

    updateOfflineVisitStatus("u1", "p1", "m-1", "synced", null, storage);
    updateOfflineVisitStatus("u1", "p1", "m-2", "failed", "Timeout jaringan", storage);

    expect(countPendingVisits("u1", "p1", storage)).toBe(1);

    const remaining = clearSyncedVisits("u1", "p1", storage);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].clientMutationId).toBe("m-2");
    expect(remaining[0].status).toBe("failed");
    expect(remaining[0].lastError).toBe("Timeout jaringan");
  });

  // Menguji sinkronisasi batch ke endpoint /api/kader/visits (berhasil & gagal)
  it("syncOfflineQueue mengirim item pending secara idempoten dan memperbarui status", async () => {
    const storage = createMemoryStorage();
    enqueueOfflineVisit(
      "u1",
      "p1",
      { clientMutationId: "m-ok", childMaskedName: "Ananda A***", payload: SAMPLE_PAYLOAD },
      storage
    );
    enqueueOfflineVisit(
      "u1",
      "p1",
      { clientMutationId: "m-err", childMaskedName: "Ananda B***", payload: SAMPLE_PAYLOAD },
      storage
    );

    // Mock fetch: sukses untuk m-ok, gagal 400 untuk m-err
    const mockFetch: typeof fetch = async (_url, init) => {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        clientMutationId?: string;
      };
      if (body.clientMutationId === "m-ok") {
        return new Response(JSON.stringify({ data: { id: "v-1" } }), { status: 201 });
      }
      return new Response(JSON.stringify({ error: "Payload ditolak" }), { status: 400 });
    };

    const result = await syncOfflineQueue("u1", "p1", {
      storage,
      fetchImpl: mockFetch,
    });

    expect(result.syncedCount).toBe(1);
    expect(result.failedCount).toBe(1);
    expect(countPendingVisits("u1", "p1", storage)).toBe(1);
  });
});
