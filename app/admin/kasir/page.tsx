"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { addDoc, collection, deleteDoc, doc, getDocs } from "firebase/firestore";
import Navbar from "@/components/Navbar";
import { db } from "@/lib/firebase";
import { hashPassword } from "@/lib/seed";
import type { PeranPengguna } from "@/types";

interface AkunKasir {
  id: string;
  nama: string;
  username: string;
  role: "kasir";
}

export default function KelolaKasirPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [kasir, setKasir] = useState<AkunKasir[]>([]);
  const [nama, setNama] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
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

  const muatKasir = async () => {
    const snapshot = await getDocs(collection(db, "pengguna"));
    const rows = snapshot.docs
      .filter((item) => item.data().role === "kasir")
      .map((item) => ({
        id: item.id,
        nama: String(item.data().nama ?? ""),
        username: String(item.data().username ?? ""),
        role: "kasir" as const,
      }))
      .sort((a, b) => a.nama.localeCompare(b.nama));
    setKasir(rows);
  };

  useEffect(() => {
    if (authorized) {
      void (async () => {
        await muatKasir();
      })();
    }
  }, [authorized]);

  const simpan = async () => {
    if (isSubmitting) return;
    setError("");
    setMessage("");

    const namaTrim = nama.trim();
    const usernameNormalized = username.trim().toLowerCase();
    if (!namaTrim || !usernameNormalized || !password) {
      setError("Nama, username, dan password wajib diisi!");
      return;
    }
    if (/\s/.test(usernameNormalized)) {
      setError("Username tidak boleh mengandung spasi!");
      return;
    }
    if (password.length < 6) {
      setError("Password minimal 6 karakter!");
      return;
    }

    setIsSubmitting(true);
    try {
      const snapshot = await getDocs(collection(db, "pengguna"));
      const usernameDipakai = snapshot.docs.some(
        (item) => String(item.data().username ?? "").trim().toLowerCase() === usernameNormalized,
      );
      if (usernameDipakai) {
        setError("Username sudah digunakan, pilih username lain!");
        return;
      }

      const passwordHash = await hashPassword(password);
      await addDoc(collection(db, "pengguna"), {
        nama: namaTrim,
        username: usernameNormalized,
        password: passwordHash,
        role: "kasir",
      });
      await muatKasir();
      setNama("");
      setUsername("");
      setPassword("");
      setMessage("Akun kasir berhasil ditambahkan.");
    } catch {
      setError("Gagal menyimpan akun kasir.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const hapus = async (akun: AkunKasir) => {
    if (!window.confirm(`Hapus akun kasir ${akun.nama} (${akun.username})?`)) return;
    setError("");
    setMessage("");
    try {
      await deleteDoc(doc(db, "pengguna", akun.id));
      await muatKasir();
      setMessage("Akun kasir berhasil dihapus.");
    } catch {
      setError("Gagal menghapus akun kasir.");
    }
  };

  if (!authorized) return null;

  return (
    <div>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-6">
        <h1 className="mb-6 text-2xl font-bold text-slate-900">Kelola Akun Kasir</h1>
        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {message && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-5 text-lg font-bold">Tambah Akun Kasir</h2>
            <label className="mb-1 block text-sm font-semibold">Nama Lengkap</label>
            <input value={nama} onChange={(event) => setNama(event.target.value)} className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2" />
            <label className="mb-1 block text-sm font-semibold">Username</label>
            <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2" />
            <label className="mb-1 block text-sm font-semibold">Password</label>
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" className="mb-5 w-full rounded-lg border border-slate-300 px-3 py-2" />
            <button onClick={simpan} disabled={isSubmitting} className="w-full rounded-lg bg-emerald-600 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">
              Simpan Akun Kasir
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-left">
                <tr>
                  <th className="px-4 py-3">Nama Lengkap</th>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {kasir.map((akun) => (
                  <tr key={akun.id} className="border-b border-slate-100">
                    <td className="px-4 py-3 font-medium">{akun.nama}</td>
                    <td className="px-4 py-3">{akun.username}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                        KASIR
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => void hapus(akun)} className="text-red-600">Hapus</button>
                    </td>
                  </tr>
                ))}
                {kasir.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Belum ada akun kasir.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
