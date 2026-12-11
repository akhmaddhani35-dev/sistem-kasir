"use client";

import { useState, type FormEvent } from "react";
import {
  Building2,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import { BottomSheet } from "@/components/BottomSheet";
import {
  formatNumberDots,
  formatRupiah,
  parseDigits,
} from "@/lib/payroll";
import type { Employee, EmployeeInput } from "@/types/payroll";

interface EmployeesTabProps {
  employees: Employee[];
  isFirebaseReady: boolean;
  onCreateEmployee: (input: EmployeeInput) => Promise<void>;
  onUpdateEmployee: (
    employeeId: string,
    input: EmployeeInput,
    salaryIncrease: number,
  ) => Promise<void>;
  onDeleteEmployee: (employeeId: string, name: string) => Promise<void>;
}

interface EmployeeFormState {
  name: string;
  position: string;
  weeklySalary: number;
  dailyDeduction: number;
  bensinFull: number;
  bensinDeduction: number;
  bonusFull: number;
  bonusDeduction: number;
  bankName: string;
  accountNumber: string;
}

const EMPTY_FORM: EmployeeFormState = {
  name: "",
  position: "",
  weeklySalary: 250000,
  dailyDeduction: 40000,
  bensinFull: 30000,
  bensinDeduction: 5000,
  bonusFull: 50000,
  bonusDeduction: 10000,
  bankName: "",
  accountNumber: "",
};

export function EmployeesTab({
  employees,
  isFirebaseReady,
  onCreateEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
}: EmployeesTabProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const openAddSheet = () => {
    setEditingEmployee(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setConfirmDelete(false);
    setSheetOpen(true);
  };

  const openEditSheet = (emp: Employee) => {
    setEditingEmployee(emp);
    setForm({
      name: emp.name,
      position: emp.position ?? "",
      weeklySalary: emp.weeklySalary,
      dailyDeduction: emp.dailyDeduction,
      bensinFull: emp.bensinFull,
      bensinDeduction: emp.bensinDeduction,
      bonusFull: emp.bonusFull,
      bonusDeduction: emp.bonusDeduction,
      bankName: emp.bankName ?? "",
      accountNumber: emp.accountNumber ?? "",
    });
    setFormError("");
    setConfirmDelete(false);
    setSheetOpen(true);
  };

  const closeSheet = () => {
    if (saving || deleting) return;
    setSheetOpen(false);
  };

  const handleQuickRaise = (amount: number) => {
    setForm((prev) => ({
      ...prev,
      weeklySalary: prev.weeklySalary + amount,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setFormError("Nama lengkap karyawan wajib diisi.");
      return;
    }
    if (
      form.weeklySalary < 0 ||
      form.dailyDeduction < 0 ||
      form.bensinFull < 0 ||
      form.bensinDeduction < 0 ||
      form.bonusFull < 0 ||
      form.bonusDeduction < 0
    ) {
      setFormError(
        "Nominal gaji, bensin, bonus, dan potongan tidak boleh negatif.",
      );
      return;
    }

    const payload: EmployeeInput = {
      name: trimmedName,
      position: form.position.trim() || undefined,
      weeklySalary: form.weeklySalary,
      dailyDeduction: form.dailyDeduction,
      bensinFull: form.bensinFull,
      bensinDeduction: form.bensinDeduction,
      bonusFull: form.bonusFull,
      bonusDeduction: form.bonusDeduction,
      bankName: form.bankName.trim() || undefined,
      accountNumber: form.accountNumber.trim() || undefined,
    };

    setSaving(true);
    try {
      if (editingEmployee) {
        const increase = form.weeklySalary - editingEmployee.weeklySalary;
        await onUpdateEmployee(editingEmployee.id, payload, increase);
      } else {
        await onCreateEmployee(payload);
      }
      setSheetOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingEmployee) return;
    setDeleting(true);
    try {
      await onDeleteEmployee(editingEmployee.id, editingEmployee.name);
      setSheetOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const salaryDiff = editingEmployee
    ? form.weeklySalary - editingEmployee.weeklySalary
    : 0;

  return (
    <div className="space-y-4">
      {/* Header + Tombol Tambah */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Data Karyawan
          </h2>
          <p className="text-xs text-slate-500">
            {employees.length} karyawan aktif terdaftar
          </p>
        </div>

        <button
          type="button"
          disabled={!isFirebaseReady}
          onClick={openAddSheet}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4 text-emerald-400" />
          <span>Tambah Karyawan</span>
        </button>
      </div>

      {/* Daftar Karyawan */}
      {employees.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-bold text-slate-900">
            Belum Ada Karyawan
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Atur gaji pokok mingguan dan potongan per hari izin masing-masing
            karyawan di sini.
          </p>
          <button
            type="button"
            disabled={!isFirebaseReady}
            onClick={openAddSheet}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            <Plus className="h-4 w-4 text-emerald-400" />
            <span>Tambah Karyawan Pertama</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {employees.map((emp) => {
            const bankLine = [emp.bankName, emp.accountNumber]
              .filter(Boolean)
              .join(" • ");

            return (
              <article
                key={emp.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="truncate text-sm font-bold text-slate-900">
                        {emp.name}
                      </h3>
                      {emp.position ? (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {emp.position}
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">
                        {bankLine || "Belum ada rekening (Tunai)"}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!isFirebaseReady}
                    onClick={() => openEditSheet(emp)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100 active:scale-95 disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                  <div className="rounded-xl bg-slate-50 px-3 py-2">
                    <div className="text-[10px] font-medium text-slate-500">
                      Gaji Pokok / Minggu
                    </div>
                    <div className="tabular-nums mt-0.5 text-sm font-extrabold text-slate-900">
                      {formatRupiah(emp.weeklySalary)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-amber-50/70 px-3 py-2">
                    <div className="text-[10px] font-medium text-amber-800">
                      Pot. Pokok / Izin
                    </div>
                    <div className="tabular-nums mt-0.5 text-sm font-extrabold text-amber-700">
                      -{formatRupiah(emp.dailyDeduction)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-3 py-2">
                    <div className="text-[10px] font-medium text-slate-500">
                      Bensin Full / Minggu
                    </div>
                    <div className="tabular-nums mt-0.5 text-sm font-extrabold text-slate-900">
                      {formatRupiah(emp.bensinFull)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-amber-50/70 px-3 py-2">
                    <div className="text-[10px] font-medium text-amber-800">
                      Pot. Bensin / Izin
                    </div>
                    <div className="tabular-nums mt-0.5 text-sm font-extrabold text-amber-700">
                      -{formatRupiah(emp.bensinDeduction)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-emerald-50/70 px-3 py-2">
                    <div className="text-[10px] font-medium text-emerald-800">
                      Bonus Full / Minggu
                    </div>
                    <div className="tabular-nums mt-0.5 text-sm font-extrabold text-emerald-700">
                      {formatRupiah(emp.bonusFull)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-amber-50/70 px-3 py-2">
                    <div className="text-[10px] font-medium text-amber-800">
                      Pot. Bonus / Izin
                    </div>
                    <div className="tabular-nums mt-0.5 text-sm font-extrabold text-amber-700">
                      -{formatRupiah(emp.bonusDeduction)}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Bottom Sheet Tambah / Edit Karyawan */}
      <BottomSheet
        open={sheetOpen}
        onClose={closeSheet}
        title={
          editingEmployee
            ? "Edit Karyawan & Kenaikan Gaji"
            : "Tambah Karyawan Baru"
        }
        subtitle={
          editingEmployee
            ? "Perubahan gaji hanya berlaku untuk minggu berjalan, tidak mengubah riwayat lalu."
            : "Masukkan profil dan nominal gaji mingguan karyawan."
        }
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {formError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {formError}
            </div>
          ) : null}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Nama Lengkap <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Contoh: Budi Santoso"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Jabatan / Bagian{" "}
              <span className="font-normal text-slate-400">(opsional)</span>
            </label>
            <input
              type="text"
              value={form.position}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, position: e.target.value }))
              }
              placeholder="Contoh: Produksi, Gudang, Kasir"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Gaji Pokok Mingguan (Rp)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs font-bold text-slate-400">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={formatNumberDots(form.weeklySalary)}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    weeklySalary: parseDigits(e.target.value),
                  }))
                }
                className="tabular-nums w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm font-bold text-slate-900 outline-none transition focus:border-slate-900"
              />
            </div>

            {/* Fitur Naikkan Gaji Cepat (khusus Mode Edit) */}
            {editingEmployee ? (
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickRaise(25000)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 active:scale-95"
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>+Rp 25.000</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickRaise(50000)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 active:scale-95"
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>+Rp 50.000</span>
                  </button>
                </div>
                {salaryDiff !== 0 ? (
                  <div
                    className={`text-[11px] font-semibold ${
                      salaryDiff > 0 ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {salaryDiff > 0
                      ? `Naik +${formatRupiah(salaryDiff)} dari ${formatRupiah(editingEmployee.weeklySalary)}`
                      : `Turun ${formatRupiah(Math.abs(salaryDiff))} dari ${formatRupiah(editingEmployee.weeklySalary)}`}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Potongan Gaji per Hari Izin (Rp)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs font-bold text-slate-400">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={formatNumberDots(form.dailyDeduction)}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    dailyDeduction: parseDigits(e.target.value),
                  }))
                }
                className="tabular-nums w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm font-bold text-slate-900 outline-none transition focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Bensin Full (Rp)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-bold text-slate-400">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatNumberDots(form.bensinFull)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      bensinFull: parseDigits(e.target.value),
                    }))
                  }
                  className="tabular-nums w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm font-bold text-slate-900 outline-none transition focus:border-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Pot. Bensin / Izin
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-bold text-slate-400">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatNumberDots(form.bensinDeduction)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      bensinDeduction: parseDigits(e.target.value),
                    }))
                  }
                  className="tabular-nums w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm font-bold text-slate-900 outline-none transition focus:border-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Bonus Full (Rp)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-bold text-slate-400">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatNumberDots(form.bonusFull)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      bonusFull: parseDigits(e.target.value),
                    }))
                  }
                  className="tabular-nums w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm font-bold text-slate-900 outline-none transition focus:border-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Pot. Bonus / Izin
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-bold text-slate-400">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatNumberDots(form.bonusDeduction)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      bonusDeduction: parseDigits(e.target.value),
                    }))
                  }
                  className="tabular-nums w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm font-bold text-slate-900 outline-none transition focus:border-slate-900"
                />
              </div>
            </div>
          </div>
          <p className="-mt-2 text-[11px] text-slate-500">
            Izin di hari Senin tetap otomatis menghanguskan bonus menjadi{" "}
            <span className="font-semibold text-rose-600">Rp 0</span>.
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Bank / E-Wallet
              </label>
              <input
                type="text"
                value={form.bankName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, bankName: e.target.value }))
                }
                placeholder="BCA / BRI / DANA"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                No. Rekening
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={form.accountNumber}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    accountNumber: e.target.value,
                  }))
                }
                placeholder="1234567890"
                className="tabular-nums w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-900"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || deleting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <span>
                {editingEmployee ? "Simpan Perubahan" : "Simpan Karyawan"}
              </span>
            )}
          </button>

          {/* Tombol Hapus Karyawan (Mode Edit) */}
          {editingEmployee ? (
            <div className="border-t border-slate-100 pt-3">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Hapus Karyawan</span>
                </button>
              ) : (
                <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 p-3">
                  <p className="text-center text-xs font-semibold text-rose-800">
                    Hapus <strong>{editingEmployee.name}</strong> dari daftar
                    aktif? Arsip riwayat sebelumnya tetap aman.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-lg border border-slate-300 bg-white py-2 text-xs font-bold text-slate-700"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => void handleDelete()}
                      className="flex items-center justify-center gap-1 rounded-lg bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                    >
                      {deleting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <span>Ya, Hapus</span>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </form>
      </BottomSheet>
    </div>
  );
}

