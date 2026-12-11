"use client";

import { useMemo, useRef, useState } from "react";
import {
  ChevronRight,
  Copy,
  Download,
  FileImage,
  Loader2,
  UserPlus,
} from "lucide-react";
import { BottomSheet } from "@/components/BottomSheet";
import { BossReportTemplate } from "@/components/export/BossReportTemplate";
import { EmployeeSlipTemplate } from "@/components/export/EmployeeSlipTemplate";
import { exportElementToPng } from "@/lib/exportPng";
import {
  buildPayrollRecord,
  buildWhatsAppSummaryText,
  formatRupiah,
  formatSavedTimestamp,
  getBonusLabel,
  sanitizeFileName,
  WORK_DAYS,
} from "@/lib/payroll";
import type {
  CurrentWeek,
  Employee,
  PayrollRecordSnapshot,
  RulesSnapshot,
  ToastMessage,
} from "@/types/payroll";

interface ReportTabProps {
  employees: Employee[];
  currentWeek: CurrentWeek;
  rules: RulesSnapshot;
  onNotify: (text: string, tone?: ToastMessage["tone"]) => void;
  onGoToEmployees: () => void;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Lanjutkan ke fallback textarea
    }
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function ReportTab({
  employees,
  currentWeek,
  rules,
  onNotify,
  onGoToEmployees,
}: ReportTabProps) {
  const bossReportRef = useRef<HTMLDivElement>(null);
  const slipRef = useRef<HTMLDivElement>(null);

  const [exportingReport, setExportingReport] = useState(false);
  const [exportingSlip, setExportingSlip] = useState(false);
  const [selectedRecord, setSelectedRecord] =
    useState<PayrollRecordSnapshot | null>(null);
  const [printedAtLabel, setPrintedAtLabel] = useState("");

  const records = useMemo(() => {
    return employees.map((emp) =>
      buildPayrollRecord(
        emp,
        currentWeek.attendance[emp.id],
        rules,
        currentWeek.mealCash[emp.id],
      ),
    );
  }, [employees, currentWeek.attendance, currentWeek.mealCash, rules]);

  const grandTotal = useMemo(
    () => records.reduce((sum, rec) => sum + rec.totalTerima, 0),
    [records],
  );

  const handleDownloadBossPng = async () => {
    if (!bossReportRef.current || records.length === 0) return;
    setExportingReport(true);
    try {
      setPrintedAtLabel(formatSavedTimestamp(new Date().toISOString()));
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      const fileName = `Laporan-Gaji-${sanitizeFileName(currentWeek.periodLabel)}.png`;
      await exportElementToPng(bossReportRef.current, fileName);
      onNotify("Laporan PNG berhasil diunduh, siap kirim ke WA!", "success");
    } catch {
      onNotify("Gagal membuat gambar PNG. Coba ulangi.", "error");
    } finally {
      setExportingReport(false);
    }
  };

  const handleCopyWhatsApp = async () => {
    if (records.length === 0) return;
    const text = buildWhatsAppSummaryText(
      currentWeek.periodLabel,
      records,
      grandTotal,
    );
    const ok = await copyTextToClipboard(text);
    if (ok) {
      onNotify("Ringkasan WA berhasil disalin ke clipboard!", "success");
    } else {
      onNotify("Gagal menyalin teks ke clipboard.", "error");
    }
  };

  const handleDownloadSlipPng = async () => {
    if (!slipRef.current || !selectedRecord) return;
    setExportingSlip(true);
    try {
      const fileName = `Slip-Gaji-${sanitizeFileName(selectedRecord.name)}-${sanitizeFileName(currentWeek.periodLabel)}.png`;
      await exportElementToPng(slipRef.current, fileName);
      onNotify(`Slip PNG ${selectedRecord.name} berhasil diunduh!`, "success");
    } catch {
      onNotify("Gagal mengunduh slip PNG.", "error");
    } finally {
      setExportingSlip(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 2 Tombol Aksi Utama */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Laporan Transfer Bos
            </h2>
            <p className="text-[11px] text-slate-500">
              Periode {currentWeek.periodLabel}
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700">
            PNG 780px HD
          </span>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={records.length === 0 || exportingReport}
            onClick={() => void handleDownloadBossPng()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exportingReport ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Membuat Gambar PNG...</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4 text-emerald-400" />
                <span>Download Laporan PNG (Siap WA)</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={records.length === 0}
            onClick={() => void handleCopyWhatsApp()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100/80 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Copy className="h-4 w-4" />
            <span>Salin Teks Ringkasan WA</span>
          </button>
        </div>
      </section>

      {/* Preview Daftar Mobile */}
      {records.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
            <FileImage className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-bold text-slate-900">
            Belum Ada Data Laporan
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Tambahkan karyawan terlebih dahulu untuk membuat laporan transfer
            mingguan.
          </p>
          <button
            type="button"
            onClick={onGoToEmployees}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white"
          >
            <UserPlus className="h-4 w-4" />
            <span>Ke Tab Karyawan</span>
          </button>
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
            <div>
              <div className="text-xs font-bold text-slate-800">
                Rincian Transfer ({records.length} Karyawan)
              </div>
              <div className="text-[11px] text-slate-500">
                Ketuk baris untuk lihat &amp; unduh Slip Gaji individu
              </div>
            </div>
          </div>

          <ul className="divide-y divide-slate-100">
            {records.map((rec, idx) => {
              const bankLine = [rec.bankName, rec.accountNumber]
                .filter(Boolean)
                .join(" • ");
              const isRecorded = rec.totalHadir + rec.totalIzin > 0;
              return (
                <li key={rec.employeeId}>
                  <button
                    type="button"
                    onClick={() => setSelectedRecord(rec)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 active:bg-slate-100"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-bold text-slate-600">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-900">
                          {rec.name}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-slate-500">
                          {bankLine || "Tunai / Tanpa rekening"}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                              !isRecorded
                                ? "bg-slate-100 text-slate-500"
                                : rec.totalHadir === 6
                                  ? "bg-emerald-50 text-emerald-700"
                                  : rec.totalIzin > 0
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {isRecorded
                              ? `${rec.totalHadir}/6 Hadir`
                              : "Belum diabsen"}
                          </span>
                          {rec.isSeninIzin ? (
                            <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                              Bonus Hangus
                            </span>
                          ) : null}
                          {(rec.uangMakan ?? 0) > 0 ? (
                            <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                              Makan +{formatRupiah(rec.uangMakan ?? 0)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <div className="text-right">
                        <div className="tabular-nums text-sm font-extrabold text-slate-900">
                          {formatRupiah(rec.totalTerima)}
                        </div>
                        <div className="text-[10px] font-medium text-emerald-700">
                          Lihat Slip
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center justify-between bg-[#0F172A] px-4 py-3.5 text-white">
            <span className="text-xs font-bold tracking-wide uppercase">
              Grand Total Transfer
            </span>
            <span className="tabular-nums text-base font-extrabold text-emerald-400">
              {formatRupiah(grandTotal)}
            </span>
          </div>
        </section>
      )}

      {/* Dedicated Off-Screen 780px PNG Template */}
      <BossReportTemplate
        ref={bossReportRef}
        periodLabel={currentWeek.periodLabel}
        records={records}
        grandTotal={grandTotal}
        rules={rules}
        printedAtLabel={printedAtLabel}
      />

      {/* Dedicated Off-Screen Slip Individu PNG Template */}
      <EmployeeSlipTemplate
        ref={slipRef}
        periodLabel={currentWeek.periodLabel}
        record={selectedRecord}
        rules={rules}
      />

      {/* Bottom Sheet Slip Gaji Individu */}
      <BottomSheet
        open={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        title={selectedRecord ? `Slip Gaji — ${selectedRecord.name}` : "Slip Gaji"}
        subtitle={`Periode ${currentWeek.periodLabel}`}
      >
        {selectedRecord ? (
          <div className="space-y-4">
            {/* Rekening & Jabatan */}
            {(selectedRecord.position ||
              selectedRecord.bankName ||
              selectedRecord.accountNumber) && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                {selectedRecord.position ? (
                  <div>
                    Jabatan:{" "}
                    <strong className="text-slate-900">
                      {selectedRecord.position}
                    </strong>
                  </div>
                ) : null}
                {selectedRecord.bankName || selectedRecord.accountNumber ? (
                  <div className="mt-0.5">
                    Rekening:{" "}
                    <strong className="text-slate-900">
                      {[selectedRecord.bankName, selectedRecord.accountNumber]
                        .filter(Boolean)
                        .join(" • ")}
                    </strong>
                  </div>
                ) : null}
              </div>
            )}

            {/* Rekap Kehadiran 6 Hari */}
            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Kehadiran Minggu Ini</span>
                <span>
                  {selectedRecord.totalHadir}/6 Hadir
                  {selectedRecord.totalIzin > 0
                    ? ` • ${selectedRecord.totalIzin} Izin`
                    : ""}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {WORK_DAYS.map(({ key, short }) => {
                  const status = selectedRecord.attendance[key];
                  const isMealCashDay =
                    status === "H" && Boolean(selectedRecord.mealCash?.[key]);
                  const isSeninIzin = key === "mon" && status === "I";
                  const style =
                    status === ""
                      ? "border-dashed border-slate-300 bg-slate-50 text-slate-400"
                      : isMealCashDay
                        ? "border-emerald-400 bg-emerald-100/80 text-emerald-800"
                        : status === "H"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : isSeninIzin
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-amber-200 bg-amber-50 text-amber-700";
                  return (
                    <div
                      key={key}
                      className={`flex h-[58px] flex-col items-center justify-between rounded-xl border py-1.5 text-center ${style}`}
                    >
                      <div className="text-[10px] leading-none font-semibold">
                        {short}
                      </div>
                      <div className="text-sm leading-none font-extrabold">
                        {isMealCashDay ? "H+" : status || "–"}
                      </div>
                      <div className="flex h-[12px] items-center justify-center">
                        {isMealCashDay ? (
                          <span className="rounded bg-emerald-600 px-1 py-[1px] text-[8px] leading-none font-bold text-white">
                            +Rp
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Rincian Perhitungan */}
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-4 text-xs">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">Gaji Pokok Mingguan</span>
                <span className="tabular-nums font-semibold text-slate-900">
                  {formatRupiah(selectedRecord.weeklySalary)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">
                  {selectedRecord.totalHadir === 0
                    ? "Belum ada hari Hadir (0/6)"
                    : WORK_DAYS.length -
                          selectedRecord.totalHadir -
                          selectedRecord.totalIzin >
                        0
                      ? `Belum Hadir / Izin (${WORK_DAYS.length - selectedRecord.totalHadir} × ${formatRupiah(selectedRecord.dailyDeduction)})`
                      : `Potongan Izin (${selectedRecord.totalIzin} × ${formatRupiah(selectedRecord.dailyDeduction)})`}
                </span>
                <span className="tabular-nums font-semibold text-amber-700">
                  {selectedRecord.totalHadir === 0
                    ? "Rp 0"
                    : `-${formatRupiah(
                        Math.max(
                          0,
                          selectedRecord.weeklySalary -
                            selectedRecord.gajiPokokBersih,
                        ),
                      )}`}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="font-bold text-slate-800">
                  Gaji Pokok Bersih ({selectedRecord.totalHadir}/6 Hadir)
                </span>
                <span className="tabular-nums font-bold text-slate-900">
                  {formatRupiah(selectedRecord.gajiPokokBersih)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">Uang Bensin</span>
                <span className="tabular-nums font-semibold text-slate-900">
                  {formatRupiah(selectedRecord.bensin)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">
                  {(selectedRecord.totalUangMakanHari ?? 0) > 0
                    ? `Uang Makan (${selectedRecord.totalUangMakanHari}h tidak makan)`
                    : "Uang Makan (Ikut makan)"}
                </span>
                <span
                  className={`tabular-nums font-semibold ${
                    (selectedRecord.uangMakan ?? 0) > 0
                      ? "text-emerald-700"
                      : "text-slate-400"
                  }`}
                >
                  {(selectedRecord.uangMakan ?? 0) > 0
                    ? `+${formatRupiah(selectedRecord.uangMakan ?? 0)}`
                    : "Rp 0"}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">
                  Bonus ({getBonusLabel(selectedRecord.bonusStatus)})
                </span>
                <span
                  className={`tabular-nums font-bold ${
                    selectedRecord.bonusStatus === "pending"
                      ? "text-slate-400"
                      : selectedRecord.bonusStatus === "forfeited"
                        ? "text-rose-600"
                        : selectedRecord.bonusStatus === "reduced"
                          ? "text-amber-700"
                          : selectedRecord.bonusStatus === "progress"
                            ? "text-slate-700"
                            : "text-emerald-700"
                  }`}
                >
                  {formatRupiah(selectedRecord.bonus)}
                </span>
              </div>
            </div>

            {/* Total Diterima */}
            <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5">
              <span className="text-xs font-bold text-emerald-900">
                TOTAL GAJI DITERIMA
              </span>
              <span className="tabular-nums text-lg font-extrabold text-emerald-700">
                {formatRupiah(selectedRecord.totalTerima)}
              </span>
            </div>

            <button
              type="button"
              disabled={exportingSlip}
              onClick={() => void handleDownloadSlipPng()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60"
            >
              {exportingSlip ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Membuat Slip PNG...</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 text-emerald-400" />
                  <span>Download Slip PNG</span>
                </>
              )}
            </button>
          </div>
        ) : null}
      </BottomSheet>
    </div>
  );
}
