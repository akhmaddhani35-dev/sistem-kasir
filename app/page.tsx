"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { hashPassword } from "@/lib/seed";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Username dan password wajib diisi!");
      return;
    }

    try {
      const snapshot = await getDocs(collection(db, "pengguna"));
      const hashed = await hashPassword(password);
      const match = snapshot.docs.find((item) => {
        const data = item.data();
        return data.username === username.trim() && data.password === hashed;
      });
      if (!match) {
        setError("Username atau password salah!");
        return;
      }
      const data = match.data();
      const role = data.role as "admin" | "kasir";
      const user = { id: match.id, nama: data.nama as string, username: data.username as string, role };
      localStorage.setItem("user", JSON.stringify(user));
      router.replace(role === "admin" ? "/admin/barang" : "/kasir");
    } catch {
      setError("Gagal terhubung ke database.");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={login} className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-600 text-2xl font-bold text-white">B</div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">TOKO BERKAH JAYA</h1>
          <p className="text-sm text-slate-500">Sistem Informasi Penjualan</p>
        </div>
        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <label className="mb-2 block text-sm font-semibold">Username</label>
        <input value={username} onChange={(event) => setUsername(event.target.value)} className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600" placeholder="Masukkan username" />
        <label className="mb-2 block text-sm font-semibold">Password</label>
        <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mb-5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600" placeholder="Masukkan password" />
        <button type="submit" className="w-full rounded-lg bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-700">LOGIN</button>
      </form>
    </main>
  );
}
