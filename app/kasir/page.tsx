"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { collection, doc, getDocs, runTransaction } from "firebase/firestore";
import Navbar from "@/components/Navbar";
import { db } from "@/lib/firebase";
import { formatNominalInput, parseNominalInput } from "@/lib/format";
import type { Barang, KeranjangItem, PeranPengguna } from "@/types";

interface SessionUser {
  id: string;
  nama: string;
  role: PeranPengguna;
}

interface Struk {
  noTransaksi: string;
  tanggal: string;
  namaKasir: string;
  items: KeranjangItem[];
  total: number;
  bayar: number;
  kembali: number;
}

export default function KasirPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [barang, setBarang] = useState<Barang[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [barangQuery, setBarangQuery] = useState("");
  const [barangDropdownOpen, setBarangDropdownOpen] = useState(false);
  const [jumlah, setJumlah] = useState("1");
  const [cart, setCart] = useState<KeranjangItem[]>([]);
  const [uangBayar, setUangBayar] = useState("");
  const [error, setError] = useState("");
  const [struk, setStruk] = useState<Struk | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem("user");
    if (!raw) {
      router.replace("/");
      return;
    }
    const session = JSON.parse(raw) as SessionUser;
    if (session.role !== "kasir") {
      router.replace("/admin/barang");
      return;
    }
    queueMicrotask(() => {
      setUser(session);
      setAuthorized(true);
    });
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

  const selected = barang.find((item) => item.id === selectedId);
  const filteredBarang = barang.filter((item) =>
    `${item.kode_barang} ${item.nama_barang}`.toLowerCase().includes(barangQuery.trim().toLowerCase()),
  );
  const total = useMemo(() => cart.reduce((sum, item) => sum + item.subtotal, 0), [cart]);
  const bayarNumber = parseNominalInput(uangBayar);
  const kembalian = bayarNumber - total;
  const formatRupiah = (angka: number) => `Rp${Number(angka || 0).toLocaleString("id-ID")}`;

  const tambahKeranjang = () => {
    setError("");
    const qty = Number(jumlah);
    if (!jumlah || !Number.isInteger(qty) || qty < 1) {
      setError("Jumlah beli minimal 1!");
      return;
    }
    if (!selected) return;
    const existing = cart.find((item) => item.id_barang === selected.id);
    const totalQty = (existing?.jumlah ?? 0) + qty;
    if (totalQty > selected.stok) {
      setError("Jumlah beli melebihi stok tersedia!");
      return;
    }
    if (existing) {
      setCart(cart.map((item) => item.id_barang === selected.id
        ? { ...item, jumlah: totalQty, subtotal: totalQty * item.harga_satuan }
        : item));
    } else {
      setCart([...cart, {
        id_barang: selected.id,
        kode_barang: selected.kode_barang,
        nama_barang: selected.nama_barang,
        harga_satuan: selected.harga,
        jumlah: qty,
        subtotal: qty * selected.harga,
        stok: selected.stok,
      }]);
    }
  };

  const localIso = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}:${String(date.getSeconds()).padStart(2, "0")}`;

  const simpanTransaksi = async () => {
    setError("");
    if (cart.length === 0) {
      setError("Keranjang belanja masih kosong!");
      return;
    }
    if (!uangBayar || !Number.isFinite(bayarNumber) || bayarNumber < total) {
      setError("Uang bayar kurang dari total belanja!");
      return;
    }
    if (!user) return;

    const sekarang = new Date();
    const tanggal = localIso(sekarang);
    const nomorAcak = Math.floor(1000 + Math.random() * 9000);
    const noTransaksi = `TRX-${tanggal.slice(0, 10).replace(/-/g, "")}-${nomorAcak}`;

    try {
      await runTransaction(db, async (transaction) => {
        const snapshots = await Promise.all(
          cart.map((item) => transaction.get(doc(db, "barang", item.id_barang))),
        );
        snapshots.forEach((snapshot, index) => {
          if (!snapshot.exists()) throw new Error("Barang tidak ditemukan.");
          const stokServer = Number(snapshot.data().stok);
          if (stokServer < cart[index].jumlah) throw new Error("Jumlah beli melebihi stok tersedia!");
        });

        const penjualanRef = doc(collection(db, "penjualan"));
        transaction.set(penjualanRef, {
          no_transaksi: noTransaksi,
          tanggal_transaksi: tanggal,
          id_pengguna: user.id,
          nama_kasir: user.nama,
          total_harga: total,
          uang_bayar: bayarNumber,
          kembalian: kembalian,
        });

        cart.forEach((item, index) => {
          const snapshot = snapshots[index];
          const stokServer = Number(snapshot.data()?.stok);
          const detailRef = doc(collection(db, "detail_penjualan"));
          transaction.set(detailRef, {
            id_penjualan: penjualanRef.id,
            id_barang: item.id_barang,
            kode_barang: item.kode_barang,
            nama_barang: item.nama_barang,
            jumlah: item.jumlah,
            harga_satuan: item.harga_satuan,
            subtotal: item.subtotal,
          });
          transaction.update(doc(db, "barang", item.id_barang), { stok: stokServer - item.jumlah });
        });
      });

      setStruk({
        noTransaksi,
        tanggal,
        namaKasir: user.nama,
        items: cart,
        total,
        bayar: bayarNumber,
        kembali: kembalian,
      });
      setCart([]);
      setUangBayar("");
      await muatBarang();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan transaksi.");
    }
  };

  const transaksiBaru = () => {
    setStruk(null);
    setCart([]);
    setUangBayar("");
    setJumlah("1");
    setSelectedId("");
    setBarangQuery("");
    setBarangDropdownOpen(false);
    setError("");
    void muatBarang();
  };

  if (!authorized) return null;

  return (
    <div>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-6">
        <h1 className="mb-6 text-2xl font-bold text-slate-900">Transaksi Penjualan Kasir</h1>
        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
            <h2 className="mb-5 text-lg font-bold">Input Item Belanja</h2>
            <label className="mb-1 block text-sm font-semibold">Pilih Barang</label>
            <div className="relative mb-4">
              <input
                type="text"
                role="combobox"
                aria-expanded={barangDropdownOpen}
                aria-controls="pilihan-barang"
                aria-autocomplete="list"
                value={barangQuery}
                onFocus={() => setBarangDropdownOpen(true)}
                onChange={(event) => {
                  setBarangQuery(event.target.value);
                  setSelectedId("");
                  setBarangDropdownOpen(true);
                }}
                placeholder="Ketik kode atau nama barang..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              />
              {barangDropdownOpen && (
                <ul id="pilihan-barang" role="listbox" className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                  {filteredBarang.length > 0 ? filteredBarang.map((item) => (
                    <li key={item.id} role="option" aria-selected={item.id === selectedId}>
                      <button
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          setSelectedId(item.id);
                          setBarangQuery(`${item.kode_barang} - ${item.nama_barang} (Stok: ${item.stok})`);
                          setBarangDropdownOpen(false);
                        }}
                        className="w-full px-3 py-2 text-left text-sm hover:bg-emerald-50"
                      >
                        {item.kode_barang} - {item.nama_barang} (Stok: {item.stok})
                      </button>
                    </li>
                  )) : (
                    <li className="px-3 py-2 text-sm text-slate-500">Barang tidak ditemukan.</li>
                  )}
                </ul>
              )}
            </div>
            <div className="mb-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-4">
              <div><div className="text-xs text-slate-500">Harga Satuan</div><div className="font-bold">{formatRupiah(selected?.harga ?? 0)}</div></div>
              <div><div className="text-xs text-slate-500">Stok Tersedia</div><div className="font-bold">{selected?.stok ?? 0}</div></div>
            </div>
            <label className="mb-1 block text-sm font-semibold">Jumlah Beli</label>
            <input type="number" min="1" value={jumlah} onChange={(event) => setJumlah(event.target.value)} className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
            <button onClick={tambahKeranjang} className="w-full rounded-lg bg-slate-900 py-3 font-semibold text-white hover:bg-slate-800">+ Tambah ke Keranjang</button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
            <h2 className="mb-4 text-lg font-bold">Daftar Keranjang Belanja</h2>
            <div className="overflow-x-auto">
              <table className="mb-5 w-full text-sm">
                <thead className="border-b border-slate-200 text-left"><tr><th className="py-2">Barang</th><th>Harga</th><th>Qty</th><th>Subtotal</th><th></th></tr></thead>
                <tbody>{cart.map((item) => (
                  <tr key={item.id_barang} className="border-b border-slate-100">
                    <td className="py-3">{item.nama_barang}</td><td>{formatRupiah(item.harga_satuan)}</td><td>{item.jumlah}</td><td>{formatRupiah(item.subtotal)}</td>
                    <td><button onClick={() => setCart(cart.filter((row) => row.id_barang !== item.id_barang))} className="text-lg font-bold text-red-600">×</button></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <div className="rounded-lg bg-slate-50 p-5">
              <div className="mb-4 flex items-end justify-between"><span className="font-semibold">TOTAL BELANJA</span><span className="text-2xl font-bold text-slate-900">{formatRupiah(total)}</span></div>
              <label className="mb-1 block text-sm font-semibold">Uang Bayar (Rp)</label>
              <input type="text" inputMode="numeric" value={uangBayar} onChange={(event) => setUangBayar(formatNominalInput(event.target.value))} className="mb-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5" />
              <div className={`mb-4 rounded-lg px-3 py-2 text-sm font-semibold ${uangBayar && kembalian < 0 ? "text-red-700" : "text-emerald-700"}`}>
                {uangBayar && kembalian < 0 ? `Kurang ${formatRupiah(Math.abs(kembalian))}` : `Kembalian ${formatRupiah(Math.max(kembalian, 0))}`}
              </div>
              <button onClick={simpanTransaksi} className="w-full rounded-lg bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-700">SIMPAN & CETAK STRUK</button>
            </div>
          </div>
        </div>
      </main>

      {struk && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5">
            <div id="area-struk" className="mx-auto rounded border border-slate-200 p-5 font-mono text-xs">
              <div className="mb-3 text-center font-bold">TOKO BERKAH JAYA</div>
              <div>No. Transaksi: {struk.noTransaksi}</div>
              <div>Tanggal & Jam: {struk.tanggal.replace("T", " ")}</div>
              <div>Nama Kasir: {struk.namaKasir}</div>
              <div className="my-3 border-t border-dashed border-slate-400" />
              {struk.items.map((item) => (
                <div key={item.id_barang} className="mb-2">
                  <div>{item.nama_barang}</div>
                  <div className="flex justify-between"><span>{item.jumlah} x {formatRupiah(item.harga_satuan)}</span><span>{formatRupiah(item.subtotal)}</span></div>
                </div>
              ))}
              <div className="my-3 border-t border-dashed border-slate-400" />
              <div className="flex justify-between font-bold"><span>TOTAL BELANJA</span><span>{formatRupiah(struk.total)}</span></div>
              <div className="flex justify-between"><span>Uang Bayar</span><span>{formatRupiah(struk.bayar)}</span></div>
              <div className="flex justify-between"><span>Kembalian</span><span>{formatRupiah(struk.kembali)}</span></div>
              <div className="mt-4 text-center">Terima kasih telah berbelanja!</div>
            </div>
            <div className="mt-5 flex gap-3 no-print">
              <button onClick={() => window.print()} className="flex-1 rounded-lg bg-slate-900 py-2.5 font-semibold text-white">Cetak Struk</button>
              <button onClick={transaksiBaru} className="flex-1 rounded-lg bg-emerald-600 py-2.5 font-semibold text-white">Transaksi Baru</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
