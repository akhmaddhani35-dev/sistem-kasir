"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { collection, getDocs } from "firebase/firestore";
import Navbar from "@/components/Navbar";
import { db } from "@/lib/firebase";
import type { DetailPenjualan, Penjualan, PeranPengguna } from "@/types";

interface BarangTerlaris {
  kode: string;
  nama: string;
  terjual: number;
  pendapatan: number;
}

export default function LaporanPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [tanggalAwal, setTanggalAwal] = useState("");
  const [tanggalAkhir, setTanggalAkhir] = useState("");
  const [appliedStart, setAppliedStart] = useState("");
  const [appliedEnd, setAppliedEnd] = useState("");
  const [penjualan, setPenjualan] = useState<Penjualan[]>([]);
  const [details, setDetails] = useState<DetailPenjualan[]>([]);
  const [selected, setSelected] = useState<Penjualan | null>(null);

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

  useEffect(() => {
    if (!authorized) return;
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    queueMicrotask(() => {
      setTanggalAwal(today);
      setTanggalAkhir(today);
      setAppliedStart(today);
      setAppliedEnd(today);
    });
  }, [authorized]);

  const muatData = async () => {
    const [salesSnapshot, detailSnapshot] = await Promise.all([
      getDocs(collection(db, "penjualan")),
      getDocs(collection(db, "detail_penjualan")),
    ]);
    setPenjualan(salesSnapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Penjualan)));
    setDetails(detailSnapshot.docs.map((item) => ({ id: item.id, ...item.data() } as DetailPenjualan)));
  };

  useEffect(() => {
    if (authorized) {
      void (async () => {
        await muatData();
      })();
    }
  }, [authorized]);

  const filter = () => {
    if (!tanggalAwal || !tanggalAkhir) return;
    setAppliedStart(tanggalAwal);
    setAppliedEnd(tanggalAkhir);
  };

  const filteredSales = useMemo(() => {
    if (!appliedStart || !appliedEnd) return [];
    return penjualan
      .filter((item) => {
        const tanggal = item.tanggal_transaksi.slice(0, 10);
        return tanggal >= appliedStart && tanggal <= appliedEnd;
      })
      .sort((a, b) => b.tanggal_transaksi.localeCompare(a.tanggal_transaksi));
  }, [penjualan, appliedStart, appliedEnd]);

  const terlaris = useMemo(() => {
    const ids = new Set(filteredSales.map((item) => item.id));
    const grouped = new Map<string, BarangTerlaris>();
    details.filter((item) => ids.has(item.id_penjualan)).forEach((item) => {
      const current = grouped.get(item.id_barang) ?? { kode: item.kode_barang, nama: item.nama_barang, terjual: 0, pendapatan: 0 };
      current.terjual += item.jumlah;
      current.pendapatan += item.subtotal;
      grouped.set(item.id_barang, current);
    });
    return Array.from(grouped.values()).sort((a, b) => b.terjual - a.terjual);
  }, [details, filteredSales]);

  const formatRupiah = (angka: number) => `Rp${Number(angka || 0).toLocaleString("id-ID")}`;
  const omzet = filteredSales.reduce((sum, item) => sum + item.total_harga, 0);
  const detailSelected = selected ? details.filter((item) => item.id_penjualan === selected.id) : [];

  if (!authorized) return null;

  return (
    <div>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-6">
        <h1 className="mb-6 text-2xl font-bold text-slate-900">Laporan Penjualan & Barang Terlaris</h1>
        <div className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div><label className="mb-1 block text-sm font-semibold">Tanggal Awal</label><input type="date" value={tanggalAwal} onChange={(event) => setTanggalAwal(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2" /></div>
          <div><label className="mb-1 block text-sm font-semibold">Tanggal Akhir</label><input type="date" value={tanggalAkhir} onChange={(event) => setTanggalAkhir(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2" /></div>
          <button onClick={filter} className="rounded-lg bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-slate-800">Filter</button>
        </div>
        <div className="mb-6 grid gap-6 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="text-sm font-semibold text-slate-500">TOTAL OMZET PERIODE TERPILIH</div><div className="mt-2 text-2xl font-bold text-emerald-700">{formatRupiah(omzet)}</div></div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="text-sm font-semibold text-slate-500">JUMLAH TRANSAKSI BERHASIL</div><div className="mt-2 text-2xl font-bold text-slate-900">{filteredSales.length}</div></div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
            <h2 className="mb-4 text-lg font-bold">Peringkat Barang Terlaris</h2>
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 text-left"><tr><th className="py-2">Rank</th><th>Barang</th><th>Terjual</th><th>Pendapatan</th></tr></thead>
              <tbody>{terlaris.map((item, index) => (
                <tr key={item.kode} className="border-b border-slate-100"><td className="py-3">#{index + 1}</td><td><div className="font-semibold">{item.nama}</div><div className="text-xs text-slate-500">{item.kode}</div></td><td>{item.terjual} pcs</td><td>{formatRupiah(item.pendapatan)}</td></tr>
              ))}</tbody>
            </table>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
            <h2 className="mb-4 text-lg font-bold">Riwayat Transaksi Penjualan</h2>
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 text-left"><tr><th className="py-2">No. Transaksi</th><th>Tanggal</th><th>Kasir</th><th>Total</th><th>Detail</th></tr></thead>
              <tbody>{filteredSales.map((item) => (
                <tr key={item.id} className="border-b border-slate-100"><td className="py-3 font-medium">{item.no_transaksi}</td><td>{item.tanggal_transaksi.replace("T", " ")}</td><td>{item.nama_kasir}</td><td>{formatRupiah(item.total_harga)}</td><td><button onClick={() => setSelected(item)} className="rounded border border-slate-300 px-2 py-1 text-emerald-700">Detail</button></td></tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      </main>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-lg">
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Detail {selected.no_transaksi}</h2><button onClick={() => setSelected(null)} className="text-xl">×</button></div>
            {detailSelected.map((item) => (
              <div key={item.id} className="flex justify-between border-b border-slate-100 py-3 text-sm"><div><div className="font-semibold">{item.nama_barang}</div><div className="text-slate-500">{item.jumlah} x {formatRupiah(item.harga_satuan)}</div></div><div className="font-semibold">{formatRupiah(item.subtotal)}</div></div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
