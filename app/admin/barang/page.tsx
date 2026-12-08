"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { addDoc, collection, deleteDoc, doc, getDocs, updateDoc } from "firebase/firestore";
import Navbar from "@/components/Navbar";
import { db } from "@/lib/firebase";
import { formatNominalInput, parseNominalInput } from "@/lib/format";
import type { Barang, PeranPengguna } from "@/types";

export default function KelolaBarangPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [barang, setBarang] = useState<Barang[]>([]);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kode, setKode] = useState("");
  const [nama, setNama] = useState("");
  const [harga, setHarga] = useState("");
  const [stok, setStok] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem("user");
    if (!raw) {
      router.replace("/");
      return;
    }
    const user = JSON.parse(raw) as { role: PeranPengguna };
    if (user.role !== "admin") {
      router.replace("/kasir");
      return;
    }
    queueMicrotask(() => setAuthorized(true));
  }, [router]);

  const muatBarang = async () => {
    const snapshot = await getDocs(collection(db, "barang"));
    const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Barang));
    rows.sort((a, b) => a.kode_barang.localeCompare(b.kode_barang));
    setBarang(rows);
  };

  useEffect(() => {
    if (authorized) {
      void (async () => {
        await muatBarang();
      })();
    }
  }, [authorized]);

  const reset = () => {
    setEditingId(null);
    setKode("");
    setNama("");
    setHarga("");
    setStok("");
    setError("");
  };

  const simpan = async () => {
    if (isSubmitting) return;
    setError("");
    const kodeNormalized = kode.trim().toUpperCase();
    const namaTrim = nama.trim();
    const namaNormalized = namaTrim.replace(/\s+/g, " ").toLowerCase();
    const hargaNumber = parseNominalInput(harga);
    const stokNumber = Number(stok);
    if (!kodeNormalized || !namaNormalized) {
      setError("Kode dan nama barang wajib diisi!");
      return;
    }
    if (!Number.isFinite(hargaNumber) || hargaNumber <= 0) {
      setError("Harga barang harus lebih dari 0!");
      return;
    }
    if (!Number.isFinite(stokNumber) || stokNumber < 0) {
      setError("Stok barang tidak boleh negatif!");
      return;
    }
    setIsSubmitting(true);
    try {
      const snapshot = await getDocs(collection(db, "barang"));
      const otherItems = snapshot.docs.filter((item) => item.id !== editingId);
      if (otherItems.some((item) =>
        String(item.data().kode_barang ?? "").trim().toUpperCase() === kodeNormalized,
      )) {
        setError("Kode barang sudah digunakan, harus unik!");
        return;
      }
      if (otherItems.some((item) =>
        String(item.data().nama_barang ?? "").trim().replace(/\s+/g, " ").toLowerCase() === namaNormalized,
      )) {
        setError("Nama barang sudah terdaftar, tidak boleh duplikat!");
        return;
      }

      const payload = { kode_barang: kodeNormalized, nama_barang: namaTrim, harga: hargaNumber, stok: stokNumber };
      if (editingId) await updateDoc(doc(db, "barang", editingId), payload);
      else await addDoc(collection(db, "barang"), payload);
      await muatBarang();
      reset();
    } catch {
      setError("Gagal menyimpan data barang.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const edit = (item: Barang) => {
    setEditingId(item.id);
    setKode(item.kode_barang);
    setNama(item.nama_barang);
    setHarga(formatNominalInput(String(item.harga)));
    setStok(String(item.stok));
  };

  const hapus = async (item: Barang) => {
    if (!window.confirm(`Hapus barang ${item.nama_barang}?`)) return;
    await deleteDoc(doc(db, "barang", item.id));
    await muatBarang();
  };

  const filtered = barang.filter((item) =>
    `${item.kode_barang} ${item.nama_barang}`.toLowerCase().includes(search.toLowerCase()),
  );
  const formatRupiah = (angka: number) => `Rp${Number(angka || 0).toLocaleString("id-ID")}`;

  if (!authorized) return null;

  return (
    <div>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Kelola Data Barang</h1>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari kode atau nama barang..." className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 sm:w-80" />
        </div>
        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-5 text-lg font-bold">{editingId ? "Edit Data Barang" : "Tambah Barang Baru"}</h2>
            <label className="mb-1 block text-sm font-semibold">Kode Barang</label>
            <input value={kode} onChange={(event) => setKode(event.target.value.toUpperCase())} className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2" />
            <label className="mb-1 block text-sm font-semibold">Nama Barang</label>
            <input value={nama} onChange={(event) => setNama(event.target.value)} className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2" />
            <label className="mb-1 block text-sm font-semibold">Harga Satuan (Rp)</label>
            <input type="text" inputMode="numeric" value={harga} onChange={(event) => setHarga(formatNominalInput(event.target.value))} className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2" />
            <label className="mb-1 block text-sm font-semibold">Stok Tersedia</label>
            <input type="number" value={stok} onChange={(event) => setStok(event.target.value)} className="mb-5 w-full rounded-lg border border-slate-300 px-3 py-2" />
            <div className="flex gap-2">
              <button onClick={simpan} disabled={isSubmitting} className="flex-1 rounded-lg bg-emerald-600 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">Simpan Barang</button>
              {editingId && <button onClick={reset} className="rounded-lg border border-slate-300 px-4 py-2.5">Batal</button>}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-left">
                <tr><th className="px-4 py-3">Kode</th><th className="px-4 py-3">Nama Barang</th><th className="px-4 py-3 text-right">Harga</th><th className="px-4 py-3">Stok</th><th className="px-4 py-3">Aksi</th></tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="px-4 py-3 font-medium">{item.kode_barang}</td>
                    <td className="px-4 py-3">{item.nama_barang}</td>
                    <td className="px-4 py-3 text-right">{formatRupiah(item.harga)}</td>
                    <td className="px-4 py-3"><span className={item.stok <= 5 ? "rounded-full border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-700" : "rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs text-emerald-700"}>{item.stok}</span></td>
                    <td className="px-4 py-3">
                      <button onClick={() => edit(item)} className="mr-2 text-emerald-700">Edit</button>
                      <button onClick={() => hapus(item)} className="text-red-600">Hapus</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
