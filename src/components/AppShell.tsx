"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Calendar,
  CalendarCheck,
  ChevronDown,
  FileImage,
  History,
  Loader2,
  RotateCcw,
  Users,
} from "lucide-react";
import { BottomSheet } from "@/components/BottomSheet";
import { Toast } from "@/components/Toast";
import { AttendanceTab } from "@/components/tabs/AttendanceTab";
import { EmployeesTab } from "@/components/tabs/EmployeesTab";
import { HistoryTab } from "@/components/tabs/HistoryTab";
import { ReportTab } from "@/components/tabs/ReportTab";
import {
  isFirebaseConfigured,
  missingFirebaseEnvKeys,
} from "@/lib/firebase";
import {
  DEFAULT_PAYROLL_RULES,
  formatPeriodLabel,
  formatRupiah,
  getCurrentWorkWeekRange,
  normalizeAttendance,
  WORK_DAYS,
} from "@/lib/payroll";
import {
  clearCurrentWeekAttendance,
  closeWeekAndStartNew,
  createEmployee,
  deleteEmployee,
  deletePayrollHistory,
  ensureInitialDocuments,
  saveEmployeeAttendance,
  subscribeCurrentWeek,
  subscribeEmployees,
  subscribePayrollHistory,
  subscribePayrollRules,
  updateCurrentWeekPeriod,
  updateEmployee,
  updatePayrollRules,
} from "@/services/firestore";
import type {
  CurrentWeek,
  DayAttendanceValue,
  DayKey,
  Employee,
  EmployeeInput,
  PayrollHistoryEntry,
  PayrollRules,
  RulesSnapshot,
  SyncStatus,
  TabId,
  ToastMessage,
} from "@/types/payroll";

const NAV_ITEMS: ReadonlyArray<{
  id: TabId;
  label: string;
  icon: typeof CalendarCheck;
}> = [
  { id: "attendance", label: "Absensi", icon: CalendarCheck },
  { id: "report", label: "Laporan", icon: FileImage },
  { id: "employees", label: "Karyawan", icon: Users },
  { id: "history", label: "Riwayat", icon: History },
];

const INITIAL_WEEK_PLACEHOLDER: CurrentWeek = {
  periodLabel: "Memuat periode...",
  startDate: "",
  endDate: "",
  attendance: {},
};

export function AppShell() {
  const [activeTab, setActiveTab] = useState<TabId>("attendance");
  const [rules, setRules] = useState<PayrollRules>({
    ...DEFAULT_PAYROLL_RULES,
  });
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [currentWeek, setCurrentWeek] = useState<CurrentWeek>(
    INITIAL_WEEK_PLACEHOLDER,
  );
  const [history, setHistory] = useState<PayrollHistoryEntry[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isFirebaseConfigured ? "connecting" : "unconfigured",
  );
  const [firestoreError, setFirestoreError] = useState<string | null>(null);
  const [initialLoading, setInitialLoading] = useState<boolean>(
    isFirebaseConfigured,
  );

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [periodSheetOpen, setPeriodSheetOpen] = useState(false);
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");
  const [savingPeriod, setSavingPeriod] = useState(false);
  const [clearingAttendance, setClearingAttendance] = useState(false);

  const showToast = useCallback(
    (text: string, tone: ToastMessage["tone"] = "success") => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), text, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 2800);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (!isFirebaseConfigured) {
      queueMicrotask(() => {
        if (cancelled) return;
        const localRange = getCurrentWorkWeekRange();
        setCurrentWeek({
          ...localRange,
          attendance: {},
        });
      });
      return () => {
        cancelled = true;
      };
    }

    const unsubs: Array<() => void> = [];

    const handleSnapshotError = (err: Error) => {
      if (cancelled) return;
      setSyncStatus("error");
      setFirestoreError(
        err.message ||
          "Gagal terhubung ke Firestore. Periksa konfigurasi Firebase dan Firestore Rules.",
      );
      setInitialLoading(false);
    };

    const startSync = async () => {
      try {
        await ensureInitialDocuments();
      } catch (err) {
        if (!cancelled) {
          handleSnapshotError(
            err instanceof Error ? err : new Error("Gagal inisialisasi DB"),
          );
        }
      }

      if (cancelled) return;

      let loadedWeek = false;
      let loadedEmployees = false;
      const markReady = () => {
        if (loadedWeek && loadedEmployees) {
          setInitialLoading(false);
          setSyncStatus("synced");
          setFirestoreError(null);
        }
      };

      unsubs.push(
        subscribePayrollRules((data) => {
          setRules(data);
        }, handleSnapshotError),
      );

      unsubs.push(
        subscribeEmployees((list) => {
          setEmployees(list);
          loadedEmployees = true;
          markReady();
        }, handleSnapshotError),
      );

      unsubs.push(
        subscribeCurrentWeek((week) => {
          setCurrentWeek(week);
          loadedWeek = true;
          markReady();
        }, handleSnapshotError),
      );

      unsubs.push(
        subscribePayrollHistory((entries) => {
          setHistory(entries);
        }, handleSnapshotError),
      );
    };

    void startSync();

    return () => {
      cancelled = true;
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, []);

  const isFirebaseReady = isFirebaseConfigured && syncStatus !== "error";

  const openPeriodEditor = () => {
    const fallback = getCurrentWorkWeekRange();
    setPeriodStart(currentWeek.startDate || fallback.startDate);
    setPeriodEnd(currentWeek.endDate || fallback.endDate);
    setPeriodSheetOpen(true);
  };

  const handleSavePeriod = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!periodStart || !periodEnd) return;
    if (periodEnd < periodStart) {
      showToast("Tanggal selesai harus setelah tanggal mulai.", "warning");
      return;
    }

    const nextLabel = formatPeriodLabel(periodStart, periodEnd);
    setSavingPeriod(true);
    try {
      if (isFirebaseConfigured) {
        await updateCurrentWeekPeriod(periodStart, periodEnd, nextLabel);
      } else {
        setCurrentWeek((prev) => ({
          ...prev,
          startDate: periodStart,
          endDate: periodEnd,
          periodLabel: nextLabel,
        }));
      }
      setPeriodSheetOpen(false);
      showToast(`Periode diperbarui ke ${nextLabel}`, "success");
    } catch {
      showToast("Gagal memperbarui periode minggu aktif.", "error");
    } finally {
      setSavingPeriod(false);
    }
  };

  const handleClearWeekAttendance = async () => {
    setClearingAttendance(true);
    try {
      if (isFirebaseConfigured) {
        await clearCurrentWeekAttendance();
      } else {
        setCurrentWeek((prev) => ({
          ...prev,
          attendance: {},
        }));
      }
      setPeriodSheetOpen(false);
      showToast("Absensi minggu ini dikosongkan ke belum tercatat (–)", "info");
    } catch {
      showToast("Gagal mengosongkan absensi minggu ini.", "error");
    } finally {
      setClearingAttendance(false);
    }
  };

  const handleSetDayStatus = async (
    employeeId: string,
    day: DayKey,
    nextStatus: DayAttendanceValue,
  ) => {
    const employee = employees.find((item) => item.id === employeeId);
    const dayFull =
      WORK_DAYS.find((item) => item.key === day)?.full ?? day.toUpperCase();
    const previousAttendance = normalizeAttendance(
      currentWeek.attendance[employeeId],
    );
    if (previousAttendance[day] === nextStatus) return;

    const nextAttendance = {
      ...previousAttendance,
      [day]: nextStatus,
    };

    // Optimistic UI update
    setCurrentWeek((prev) => ({
      ...prev,
      attendance: {
        ...prev.attendance,
        [employeeId]: nextAttendance,
      },
    }));

    const empName = employee?.name ?? "Karyawan";
    if (day === "mon" && nextStatus === "I") {
      showToast(
        `Izin Senin (${empName}): Bonus mingguan hangus Rp 0`,
        "warning",
      );
    } else if (nextStatus === "H") {
      showToast(`${empName} (${dayFull}): Hadir`, "success");
    } else if (nextStatus === "I") {
      showToast(`${empName} (${dayFull}): Izin`, "info");
    } else {
      showToast(`${empName} (${dayFull}): Belum dicatat`, "info");
    }

    if (!isFirebaseConfigured) return;

    try {
      await saveEmployeeAttendance(employeeId, nextAttendance);
    } catch {
      // Revert optimistic update on failure
      setCurrentWeek((prev) => ({
        ...prev,
        attendance: {
          ...prev.attendance,
          [employeeId]: previousAttendance,
        },
      }));
      showToast("Gagal menyimpan perubahan absensi ke Firebase.", "error");
    }
  };

  const handleCloseWeek = async () => {
    try {
      const result = await closeWeekAndStartNew({
        currentWeek,
        employees,
        rules,
      });
      showToast(
        `Riwayat tersimpan! Minggu baru dimulai: ${result.nextPeriodLabel}`,
        "success",
      );
    } catch {
      showToast("Gagal menyimpan riwayat mingguan.", "error");
      throw new Error("closeWeek failed");
    }
  };

  const handleCreateEmployee = async (input: EmployeeInput) => {
    try {
      await createEmployee(input);
      showToast(`Karyawan ${input.name} berhasil ditambahkan`, "success");
    } catch {
      showToast("Gagal menambahkan karyawan. Periksa Firestore Rules.", "error");
      throw new Error("createEmployee failed");
    }
  };

  const handleUpdateEmployee = async (
    employeeId: string,
    input: EmployeeInput,
    salaryIncrease: number,
  ) => {
    try {
      await updateEmployee(employeeId, input);
      if (salaryIncrease > 0) {
        showToast(
          `Gaji ${input.name} naik +${formatRupiah(salaryIncrease)}!`,
          "success",
        );
      } else {
        showToast(`Data ${input.name} berhasil diperbarui`, "success");
      }
    } catch {
      showToast("Gagal memperbarui data karyawan.", "error");
      throw new Error("updateEmployee failed");
    }
  };

  const handleDeleteEmployee = async (employeeId: string, name: string) => {
    try {
      await deleteEmployee(employeeId);
      showToast(`${name} dihapus dari daftar aktif`, "info");
    } catch {
      showToast("Gagal menghapus karyawan.", "error");
      throw new Error("deleteEmployee failed");
    }
  };

  const handleUpdateRules = async (nextRules: RulesSnapshot) => {
    try {
      await updatePayrollRules(nextRules);
      showToast("Aturan global bensin diperbarui", "success");
    } catch {
      showToast("Gagal menyimpan aturan bensin.", "error");
      throw new Error("updatePayrollRules failed");
    }
  };

  const handleDeleteHistory = async (
    historyId: string,
    periodLabel: string,
  ) => {
    try {
      await deletePayrollHistory(historyId);
      showToast(`Arsip ${periodLabel} berhasil dihapus`, "info");
    } catch {
      showToast("Gagal menghapus arsip riwayat.", "error");
      throw new Error("deletePayrollHistory failed");
    }
  };

  const syncDotClass =
    syncStatus === "synced"
      ? "bg-emerald-500 ring-emerald-200"
      : syncStatus === "connecting"
        ? "animate-pulse bg-amber-400 ring-amber-200"
        : syncStatus === "unconfigured"
          ? "bg-amber-500 ring-amber-200"
          : "bg-rose-500 ring-rose-200";

  const syncLabel =
    syncStatus === "synced"
      ? "Tersinkron Firebase"
      : syncStatus === "connecting"
        ? "Menghubungkan..."
        : syncStatus === "unconfigured"
          ? "Env belum diisi"
          : "Koneksi bermasalah";

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col border-x border-slate-200 bg-slate-50 pb-24 shadow-xl">
      {/* Toast Notification */}
      <Toast toast={toast} />

      {/* Sticky Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0F172A] text-emerald-400 shadow-xs">
              <CalendarCheck className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm leading-tight font-extrabold tracking-tight text-slate-900">
                GajiHRD
              </h1>
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-block h-2 w-2 rounded-full ring-2 ${syncDotClass}`}
                  title={syncLabel}
                />
                <span className="text-[10px] font-medium text-slate-500">
                  {syncLabel}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={openPeriodEditor}
            className="inline-flex max-w-[205px] items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-800 transition hover:bg-slate-200/70 active:scale-95"
            title="Klik untuk ubah periode minggu aktif"
          >
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-600" />
            <span className="truncate">{currentWeek.periodLabel}</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-4">
        {/* Banner Ramah Jika Env Firebase Belum Diisi */}
        {!isFirebaseConfigured ? (
          <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 shadow-xs">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="space-y-1.5">
                <div className="font-bold">
                  Konfigurasi Firebase Belum Lengkap
                </div>
                <p className="leading-relaxed text-amber-900">
                  Isi 6 variabel berikut di file{" "}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                    .env.local
                  </code>{" "}
                  (atau Environment Variables di Vercel), lalu muat ulang server
                  agar data tersinkron real-time ke Firestore:
                </p>
                <ul className="space-y-0.5 font-mono text-[10px] text-amber-800">
                  {missingFirebaseEnvKeys.map((key) => (
                    <li key={key}>• {key}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : null}

        {/* Banner Error Firestore (misal Rules belum dipublish) */}
        {firestoreError ? (
          <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div className="space-y-1">
                <div className="font-bold">Koneksi Firestore Bermasalah</div>
                <p className="leading-relaxed">{firestoreError}</p>
                <p className="text-[11px] text-rose-700">
                  Pastikan isi file{" "}
                  <code className="rounded bg-rose-100 px-1 font-mono">
                    firestore.rules
                  </code>{" "}
                  sudah ditempel dan di-Publish di Firebase Console → Firestore
                  Database → Rules.
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {initialLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500">
            <Loader2 className="h-7 w-7 animate-spin text-slate-900" />
            <p className="mt-3 text-xs font-semibold">
              Menyinkronkan data dari Firebase...
            </p>
          </div>
        ) : (
          <>
            {activeTab === "attendance" ? (
              <AttendanceTab
                employees={employees}
                currentWeek={currentWeek}
                rules={rules}
                isFirebaseReady={isFirebaseReady}
                onSetDayStatus={handleSetDayStatus}
                onCloseWeek={handleCloseWeek}
                onGoToEmployees={() => setActiveTab("employees")}
              />
            ) : null}

            {activeTab === "report" ? (
              <ReportTab
                employees={employees}
                currentWeek={currentWeek}
                rules={rules}
                onNotify={showToast}
                onGoToEmployees={() => setActiveTab("employees")}
              />
            ) : null}

            {activeTab === "employees" ? (
              <EmployeesTab
                employees={employees}
                isFirebaseReady={isFirebaseReady}
                onCreateEmployee={handleCreateEmployee}
                onUpdateEmployee={handleUpdateEmployee}
                onDeleteEmployee={handleDeleteEmployee}
              />
            ) : null}

            {activeTab === "history" ? (
              <HistoryTab
                rules={rules}
                history={history}
                isFirebaseReady={isFirebaseReady}
                onUpdateRules={handleUpdateRules}
                onDeleteHistory={handleDeleteHistory}
                onNotify={showToast}
              />
            ) : null}
          </>
        )}
      </main>

      {/* Fixed Bottom Navigation Bar (4 Tab) */}
      <nav
        aria-label="Navigasi utama"
        className="fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 border-t border-slate-200 bg-white/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md"
      >
        <div className="grid grid-cols-4 gap-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center rounded-xl py-1.5 transition active:scale-95 ${
                  isActive
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${isActive ? "text-emerald-400" : ""}`}
                />
                <span className="mt-0.5 text-[10px] font-bold">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom Sheet Ubah Periode Minggu Aktif */}
      <BottomSheet
        open={periodSheetOpen}
        onClose={() => {
          if (!savingPeriod) setPeriodSheetOpen(false);
        }}
        title="Ubah Periode Minggu Aktif"
        subtitle="Atur tanggal Senin–Sabtu yang sedang berjalan."
      >
        <form onSubmit={handleSavePeriod} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Tanggal Mulai (Senin)
              </label>
              <input
                type="date"
                required
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Tanggal Selesai (Sabtu)
              </label>
              <input
                type="date"
                required
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {periodStart && periodEnd ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
              Label periode:{" "}
              <strong className="text-slate-900">
                {formatPeriodLabel(periodStart, periodEnd)}
              </strong>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => {
              const range = getCurrentWorkWeekRange();
              setPeriodStart(range.startDate);
              setPeriodEnd(range.endDate);
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Gunakan Minggu Ini (Senin – Sabtu)</span>
          </button>

          <button
            type="submit"
            disabled={savingPeriod || clearingAttendance}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {savingPeriod ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menyimpan Periode...</span>
              </>
            ) : (
              <span>Simpan Periode</span>
            )}
          </button>

          <div className="border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={savingPeriod || clearingAttendance}
              onClick={() => void handleClearWeekAttendance()}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60"
            >
              {clearingAttendance ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RotateCcw className="h-3.5 w-3.5" />
              )}
              <span>Kosongkan Absensi Minggu Ini ke Belum Tercatat (–)</span>
            </button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}

