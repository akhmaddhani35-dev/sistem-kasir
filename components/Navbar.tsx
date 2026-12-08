"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { PeranPengguna } from "@/types";

interface SessionUser {
  id: string;
  nama: string;
  username: string;
  role: PeranPengguna;
}

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem("user");
    queueMicrotask(() => setUser(raw ? (JSON.parse(raw) as SessionUser) : null));
  }, []);

  const logout = () => {
    localStorage.removeItem("user");
    router.replace("/");
  };

  if (!user) return null;

  return (
    <nav className="no-print h-16 bg-white border-b border-slate-200 shadow-sm">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center bg-emerald-600 text-white rounded-lg font-bold">B</div>
          <div>
            <div className="font-bold text-slate-900">TOKO BERKAH JAYA</div>
            <div className="text-xs text-slate-500">Sistem Informasi Penjualan</div>
          </div>
        </div>

        <div className="hidden items-center md:flex">
          {user.role === "admin" ? (
            <>
              <Link href="/admin/barang" className={`rounded-lg px-4 py-2 text-sm ${pathname === "/admin/barang" ? "bg-emerald-50 text-emerald-700 font-semibold" : "text-slate-600"}`}>
                Kelola Barang
              </Link>
              <Link href="/admin/kasir" className={`rounded-lg px-4 py-2 text-sm ${pathname === "/admin/kasir" ? "bg-emerald-50 text-emerald-700 font-semibold" : "text-slate-600"}`}>
                Kelola Kasir
              </Link>
              <Link href="/admin/laporan" className={`rounded-lg px-4 py-2 text-sm ${pathname === "/admin/laporan" ? "bg-emerald-50 text-emerald-700 font-semibold" : "text-slate-600"}`}>
                Laporan Penjualan
              </Link>
            </>
          ) : (
            <span className="rounded-lg bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
              Transaksi Kasir
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-sm font-semibold text-slate-800">{user.nama}</div>
            <div className="text-xs font-bold text-slate-500">{user.role.toUpperCase()}</div>
          </div>
          <button onClick={logout} className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-100">
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
