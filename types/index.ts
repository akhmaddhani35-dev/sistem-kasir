export type PeranPengguna = "admin" | "kasir";

export interface Pengguna {
  id: string;
  nama: string;
  username: string;
  password: string;
  role: PeranPengguna;
}

export interface Barang {
  id: string;
  kode_barang: string;
  nama_barang: string;
  harga: number;
  stok: number;
}

export interface Penjualan {
  id: string;
  no_transaksi: string;
  tanggal_transaksi: string;
  id_pengguna: string;
  nama_kasir: string;
  total_harga: number;
  uang_bayar: number;
  kembalian: number;
}

export interface DetailPenjualan {
  id: string;
  id_penjualan: string;
  id_barang: string;
  kode_barang: string;
  nama_barang: string;
  jumlah: number;
  harga_satuan: number;
  subtotal: number;
}

export interface KeranjangItem {
  id_barang: string;
  kode_barang: string;
  nama_barang: string;
  harga_satuan: number;
  jumlah: number;
  subtotal: number;
  stok: number;
}
