"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Archive,
  ArrowRight,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Loader2,
  RotateCcw,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { BottomSheet } from "@/components/BottomSheet";
import {
  calculateEmployeePayroll,
  formatRupiah,
  normalizeAttendance,
  normalizeMealCash,
  shiftWeekRange,
  WORK_DAYS,
} from "@/lib/payroll";
import type {
  CurrentWeek,
  DayAttendanceValue,
  DayKey,
  Employee,
  RulesSnapshot,
} from "@/types/payroll";

interface AttendanceTabProps {
  employees: Employee[];
  currentWeek: CurrentWeek;
  rules: RulesSnapshot;
  isFirebaseReady: boolean;
  onSetDayStatus: (
    employeeId: string,
    day: DayKey,
    status: DayAttendanceValue,
    takeMealCash?: boolean,
  ) => Promise<void>;
  onCloseWeek: () => Promise<void>;
  onGoToEmployees: () => void;
}

interface DayPickerTarget {
  employeeId: string;
  employeeName: string;
  day: DayKey;
  dayFull: string;
  currentStatus: DayAttendanceValue;
  currentMealCash: boolean;
}

export function AttendanceTab({
  employees,
  currentWeek,
  rules,
  isFirebaseReady,
  onSetDayStatus,
  onCloseWeek,
  onGoToEmployees,
}: AttendanceTabProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [closingWeek, setClosingWeek] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<DayPickerTarget | null>(
    null,
  );

  useEffect(() => {
    if (!pickerTarget) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPickerTarget(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pickerTarget]);

  const computedRows = useMemo(() => {
    return employees.map((emp) => {
      const attendance = normalizeAttendance(currentWeek.attendance[emp.id]);
      const mealCash = normalizeMealCash(
        currentWeek.mealCash[emp.id],
        attendance,
      );
      const calc = calculateEmployeePayroll(emp, attendance, rules, mealCash);
      return { employee: emp, attendance, mealCash, calc };
    });
  }, [employees, currentWeek.attendance, currentWeek.mealCash, rules]);

  const summary = useMemo(() => {
    let grandTotal = 0;
    let fullCount = 0;
    let totalIzinDays = 0;
    let incompleteEmployees = 0;
    for (const row of computedRows) {
      grandTotal += row.calc.totalTerima;
      if (row.calc.totalHadir === WORK_DAYS.length) fullCount += 1;
      totalIzinDays += row.calc.totalIzin;
      if (row.calc.totalBelumDicatat > 0) incompleteEmployees += 1;
    }
    return { grandTotal, fullCount, totalIzinDays, incompleteEmployees };
  }, [computedRows]);

  const nextWeekPreview = useMemo(
    () => shiftWeekRange(currentWeek.startDate, currentWeek.endDate, 7),
    [currentWeek.startDate, currentWeek.endDate],
  );

  const handleConfirmCloseWeek = async () => {
    setClosingWeek(true);
    try {
      await onCloseWeek();
      setConfirmOpen(false);
    } finally {
      setClosingWeek(false);
    }
  };

  const handleSelectDayStatus = async (
    status: DayAttendanceValue,
    takeMealCash = false,
  ) => {
    if (!pickerTarget) return;
    const { employeeId, day } = pickerTarget;
    setPickerTarget(null);
    await onSetDayStatus(employeeId, day, status, takeMealCash);
  };

  return (
    <div className="space-y-4">
      {/* Summary Card Gelap (#0F172A) */}
      <section className="rounded-2xl bg-[#0F172A] p-5 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
            Total Estimasi Transfer Minggu Ini
          </span>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
            Real-time
          </span>
        </div>

        <div className="tabular-nums mt-2 text-3xl font-extrabold tracking-tight text-white">
          {formatRupiah(summary.grandTotal)}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-800 pt-3.5">
          <div className="rounded-xl bg-slate-800/70 px-2.5 py-2">
            <div className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
              <Users className="h-3 w-3" />
              <span>Karyawan</span>
            </div>
            <div className="tabular-nums mt-0.5 text-base font-bold text-white">
              {employees.length}
            </div>
          </div>

          <div className="rounded-xl bg-emerald-950/60 px-2.5 py-2">
            <div className="flex items-center gap-1 text-[10px] font-medium text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              <span>Full 6 Hari</span>
            </div>
            <div className="tabular-nums mt-0.5 text-base font-bold text-emerald-400">
              {summary.fullCount}
            </div>
          </div>

          <div className="rounded-xl bg-amber-950/50 px-2.5 py-2">
            <div className="flex items-center gap-1 text-[10px] font-medium text-amber-300">
              <AlertCircle className="h-3 w-3" />
              <span>Total Izin</span>
            </div>
            <div className="tabular-nums mt-0.5 text-base font-bold text-amber-400">
              {summary.totalIzinDays} hari
            </div>
          </div>
        </div>
      </section>

      {/* Petunjuk Tap Cepat */}
      <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
        <div className="text-[11px] font-semibold text-slate-600">
          Ketuk tombol hari untuk pilih status:
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
          <span className="inline-flex items-center rounded-md border border-dashed border-slate-300 bg-slate-50 px-2 py-0.5 text-slate-500">
            – Belum
          </span>
          <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-700">
            H Hadir
          </span>
          <span className="inline-flex items-center rounded-md border border-emerald-300 bg-emerald-100/80 px-2 py-0.5 text-emerald-800">
            H+ Uang Makan
          </span>
          <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-700">
            I Izin
          </span>
          <span className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-rose-700">
            Sen I = Hangus
          </span>
        </div>
      </div>

      {/* Daftar Kartu Karyawan */}
      {employees.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
            <CalendarCheck2 className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-bold text-slate-900">
            Belum Ada Karyawan
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Tambahkan data karyawan terlebih dahulu agar absensi harian dan gaji
            mingguan langsung terhitung otomatis.
          </p>
          <button
            type="button"
            onClick={onGoToEmployees}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98]"
          >
            <UserPlus className="h-4 w-4" />
            <span>Tambah Karyawan</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {computedRows.map(({ employee, attendance, mealCash, calc }) => {
            const badgeClass = !calc.hasAnyAttendance
              ? "bg-slate-100 text-slate-500 border-slate-200"
              : calc.isSeninIzin
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : calc.totalIzin > 0
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : calc.totalHadir === WORK_DAYS.length
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-100 text-slate-700 border-slate-200";

            return (
              <article
                key={employee.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                {/* Header Kartu */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="truncate text-sm font-bold text-slate-900">
                        {employee.name}
                      </h3>
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}
                      >
                        {calc.hasAnyAttendance
                          ? `${calc.totalHadir}/6 Hadir`
                          : "Belum diabsen"}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {employee.position ? (
                        <span className="text-[11px] text-slate-500">
                          {employee.position}
                        </span>
                      ) : null}
                      {calc.isSeninIzin ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-rose-200">
                          Bonus Hangus (Izin Senin)
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="text-[10px] font-medium text-slate-400">
                      Total Terima
                    </div>
                    <div
                      className={`tabular-nums text-base font-extrabold ${
                        calc.totalTerima > 0
                          ? "text-emerald-700"
                          : "text-slate-400"
                      }`}
                    >
                      {formatRupiah(calc.totalTerima)}
                    </div>
                  </div>
                </div>

                {/* 6 Tombol Hari (Sen - Sab) */}
                <div className="mt-3.5 grid grid-cols-6 gap-1.5">
                  {WORK_DAYS.map(({ key, short, full }) => {
                    const status = attendance[key];
                    const isMealCashDay = status === "H" && mealCash[key];
                    const isSeninIzinDay = key === "mon" && status === "I";
                    const buttonStyle =
                      status === ""
                        ? "border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        : isMealCashDay
                          ? "border-emerald-400 bg-emerald-100/80 text-emerald-800 hover:bg-emerald-100"
                          : status === "H"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80"
                            : isSeninIzinDay
                              ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100/80"
                              : "border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100/80";

                    const statusText =
                      status === ""
                        ? "Belum dicatat"
                        : isMealCashDay
                          ? "Hadir + Uang Makan"
                          : status === "H"
                            ? "Hadir"
                            : "Izin";

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          setPickerTarget({
                            employeeId: employee.id,
                            employeeName: employee.name,
                            day: key,
                            dayFull: full,
                            currentStatus: status,
                            currentMealCash: isMealCashDay,
                          })
                        }
                        aria-label={`${employee.name} hari ${full}: ${statusText}. Ketuk untuk pilih status.`}
                        className={`flex h-[62px] flex-col items-center justify-between rounded-xl border px-0.5 py-1.5 transition active:scale-95 ${buttonStyle}`}
                      >
                        <span className="text-[10px] leading-none font-semibold opacity-80">
                          {short}
                        </span>
                        <span className="text-[15px] leading-none font-extrabold">
                          {isMealCashDay ? "H+" : status || "–"}
                        </span>
                        <span className="flex h-[13px] items-center justify-center">
                          {isMealCashDay ? (
                            <span className="rounded bg-emerald-600 px-1 py-[1px] text-[8px] leading-none font-bold text-white">
                              +Rp
                            </span>
                          ) : isSeninIzinDay ? (
                            <span className="text-[8px] leading-none font-bold text-rose-600">
                              Hangus
                            </span>
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Rincian Ringkas */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600">
                  {calc.totalHadir === 0 ? (
                    <span className="text-slate-400">
                      {calc.totalIzin > 0
                        ? `Belum ada hari Hadir (H) tercatat • ${calc.totalIzin} hari Izin`
                        : "Belum ada absensi — ketuk hari untuk pilih Hadir (H) atau Izin (I)"}
                    </span>
                  ) : (
                    <div className="tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>
                        Pokok{" "}
                        <strong className="font-semibold text-slate-800">
                          {formatRupiah(calc.gajiPokokBersih)}
                        </strong>
                      </span>
                      <span className="text-slate-300">•</span>
                      <span>
                        Bensin{" "}
                        <strong
                          className={
                            calc.totalIzin > 0 &&
                            calc.bensin < employee.bensinFull
                              ? "font-semibold text-amber-700"
                              : "font-semibold text-slate-800"
                          }
                        >
                          {formatRupiah(calc.bensin)}
                        </strong>
                      </span>
                      <span className="text-slate-300">•</span>
                      <span>
                        Bonus{" "}
                        <strong
                          className={
                            calc.bonusStatus === "forfeited"
                              ? "font-bold text-rose-600"
                              : calc.bonusStatus === "reduced"
                                ? "font-semibold text-amber-700"
                                : calc.bonusStatus === "progress"
                                  ? "font-semibold text-slate-700"
                                  : "font-semibold text-emerald-700"
                          }
                        >
                          {calc.bonusStatus === "forfeited"
                            ? "Rp 0 (Hangus)"
                            : formatRupiah(calc.bonus)}
                        </strong>
                      </span>
                      {calc.uangMakan > 0 ? (
                        <>
                          <span className="text-slate-300">•</span>
                          <span>
                            Makan{" "}
                            <strong className="font-semibold text-emerald-700">
                              +{formatRupiah(calc.uangMakan)} (
                              {calc.totalUangMakanHari}h)
                            </strong>
                          </span>
                        </>
                      ) : null}
                    </div>
                  )}
                </div>
              </article>
            );
          })}

          {/* Tombol Tutup Minggu & Simpan ke Riwayat */}
          <div className="pt-2">
            <button
              type="button"
              disabled={!isFirebaseReady}
              onClick={() => setConfirmOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Archive className="h-4 w-4 text-emerald-400" />
              <span>Simpan ke Riwayat &amp; Mulai Minggu Baru</span>
            </button>
          </div>
        </div>
      )}

      {/* Mini Dialog Pilihan Status Absensi (Ringkas & Anti Salah Pencet) */}
      {pickerTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Pilih absensi ${pickerTarget.dayFull}`}
        >
          <button
            type="button"
            aria-label="Tutup pilihan absensi"
            onClick={() => setPickerTarget(null)}
            className="animate-backdrop-in fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-[316px] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xl">
            <div className="flex items-center justify-between gap-2 pb-2.5">
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold text-slate-900">
                  {pickerTarget.dayFull} • {pickerTarget.employeeName}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPickerTarget(null)}
                aria-label="Batal"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleSelectDayStatus("H", false)}
                  className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2.5 text-center transition active:scale-95 ${
                    pickerTarget.currentStatus === "H" &&
                    !pickerTarget.currentMealCash
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold whitespace-nowrap">
                    <span
                      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-[10px] leading-none font-extrabold ${
                        pickerTarget.currentStatus === "H" &&
                        !pickerTarget.currentMealCash
                          ? "bg-white/20 text-white"
                          : "bg-emerald-600 text-white"
                      }`}
                    >
                      {pickerTarget.currentStatus === "H" &&
                      !pickerTarget.currentMealCash ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        "H"
                      )}
                    </span>
                    <span>Hadir</span>
                  </div>
                  <span
                    className={`mt-1 text-[10px] leading-none font-medium ${
                      pickerTarget.currentStatus === "H" &&
                      !pickerTarget.currentMealCash
                        ? "text-emerald-100"
                        : "text-emerald-700/80"
                    }`}
                  >
                    Ikut makan
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleSelectDayStatus("H", true)}
                  className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2.5 text-center transition active:scale-95 ${
                    pickerTarget.currentStatus === "H" &&
                    pickerTarget.currentMealCash
                      ? "border-emerald-700 bg-emerald-700 text-white shadow-xs"
                      : "border-emerald-300 bg-emerald-50/90 text-emerald-900 hover:bg-emerald-100"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold whitespace-nowrap">
                    <span
                      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-[10px] leading-none font-extrabold ${
                        pickerTarget.currentStatus === "H" &&
                        pickerTarget.currentMealCash
                          ? "bg-white/20 text-white"
                          : "bg-emerald-700 text-white"
                      }`}
                    >
                      {pickerTarget.currentStatus === "H" &&
                      pickerTarget.currentMealCash ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        "H+"
                      )}
                    </span>
                    <span>Uang Makan</span>
                  </div>
                  <span
                    className={`tabular-nums mt-1 text-[10px] leading-none font-semibold ${
                      pickerTarget.currentStatus === "H" &&
                      pickerTarget.currentMealCash
                        ? "text-emerald-100"
                        : "text-emerald-700"
                    }`}
                  >
                    +{formatRupiah(rules.uangMakanHarian)}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleSelectDayStatus("I", false)}
                className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold transition active:scale-95 ${
                  pickerTarget.day === "mon"
                    ? pickerTarget.currentStatus === "I"
                      ? "border-rose-600 bg-rose-600 text-white shadow-xs"
                      : "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100"
                    : pickerTarget.currentStatus === "I"
                      ? "border-amber-600 bg-amber-600 text-white shadow-xs"
                      : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-extrabold ${
                    pickerTarget.currentStatus === "I"
                      ? "bg-white/20 text-white"
                      : pickerTarget.day === "mon"
                        ? "bg-rose-600 text-white"
                        : "bg-amber-600 text-white"
                  }`}
                >
                  {pickerTarget.currentStatus === "I" ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    "I"
                  )}
                </span>
                <span>Izin</span>
                {pickerTarget.day === "mon" ? (
                  <span
                    className={`text-[10px] font-semibold ${
                      pickerTarget.currentStatus === "I"
                        ? "text-rose-100"
                        : "text-rose-600"
                    }`}
                  >
                    (Bonus hangus Rp 0)
                  </span>
                ) : null}
              </button>
            </div>

            {pickerTarget.currentStatus !== "" ? (
              <button
                type="button"
                onClick={() => void handleSelectDayStatus("", false)}
                className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg bg-slate-100 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Kosongkan (–)</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Bottom Sheet Konfirmasi Tutup Minggu */}
      <BottomSheet
        open={confirmOpen}
        onClose={() => {
          if (!closingWeek) setConfirmOpen(false);
        }}
        title="Simpan Riwayat & Mulai Minggu Baru?"
        subtitle="Snapshot gaji minggu ini akan disimpan permanen ke arsip."
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">Periode diarsipkan</span>
              <span className="font-bold text-slate-900">
                {currentWeek.periodLabel}
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">Jumlah karyawan</span>
              <span className="font-bold text-slate-900">
                {employees.length} orang
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between border-t border-slate-200 pt-2">
              <span className="font-semibold text-slate-700">
                Grand Total Transfer
              </span>
              <span className="tabular-nums text-sm font-extrabold text-emerald-700">
                {formatRupiah(summary.grandTotal)}
              </span>
            </div>
          </div>

          {summary.incompleteEmployees > 0 ? (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Masih ada <strong>{summary.incompleteEmployees} karyawan</strong>{" "}
                dengan hari absensi yang belum dicatat (–). Pastikan sudah sesuai
                sebelum menyimpan arsip.
              </span>
            </div>
          ) : null}

          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs text-emerald-900">
            <ArrowRight className="h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              Periode aktif akan maju otomatis ke{" "}
              <strong>{nextWeekPreview.periodLabel}</strong> dan seluruh absensi
              direset ke <strong>belum tercatat (–)</strong>.
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={closingWeek}
              onClick={() => setConfirmOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={closingWeek}
              onClick={() => void handleConfirmCloseWeek()}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-3 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {closingWeek ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>Ya, Simpan &amp; Reset</span>
              )}
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
