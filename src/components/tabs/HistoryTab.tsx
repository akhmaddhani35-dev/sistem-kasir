"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ChevronRight,
  Clock,
  Copy,
  Download,
  History,
  Loader2,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { BottomSheet } from "@/components/BottomSheet";
import { BossReportTemplate } from "@/components/export/BossReportTemplate";
import { exportElementToPng } from "@/lib/exportPng";
import {
  buildWhatsAppSummaryText,
  formatNumberDots,
  formatRupiah,
  formatSavedTimestamp,
  parseDigits,
  sanitizeFileName,
} from "@/lib/payroll";
import type {
  PayrollHistoryEntry,
  PayrollRules,
  RulesSnapshot,
  ToastMessage,
} from "@/types/payroll";

interface HistoryTabProps {
  rules: PayrollRules;
  history: PayrollHistoryEntry[];
  isFirebaseReady: boolean;
  onUpdateRules: (rules: RulesSnapshot) => Promise<void>;
  onDeleteHistory: (historyId: string, periodLabel: string) => Promise<void>;
  onNotify: (text: string, tone?: ToastMessage["tone"]) => void;
}

export function HistoryTab({
  rules,
  history,
  isFirebaseReady,
  onUpdateRules,
  onDeleteHistory,
  onNotify,
}: HistoryTabProps) {
  const historyReportRef = useRef<HTMLDivElement>(null);

  const [rulesSheetOpen, setRulesSheetOpen] = useState(false);
  const [rulesForm, setRulesForm] = useState<RulesSnapshot>({
    bensinFull: rules.bensinFull,
    potonganBensin: rules.potonganBensin,
    uangMakanHarian: rules.uangMakanHarian,
  });
  const [savingRules, setSavingRules] = useState(false);

  const [selectedHistory, setSelectedHistory] =
    useState<PayrollHistoryEntry | null>(null);
  const [exportingHistoryPng, setExportingHistoryPng] = useState(false);
  const [confirmDeleteHistory, setConfirmDeleteHistory] = useState(false);
  const [deletingHistory, setDeletingHistory] = useState(false);

  const openRulesSheet = () => {
    setRulesForm({
      bensinFull: rules.bensinFull,
      potonganBensin: rules.potonganBensin,
      uangMakanHarian: rules.uangMakanHarian,
    });
    setRulesSheetOpen(true);
  };

  const handleSaveRules = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingRules(true);
    try {
      await onUpdateRules(rulesForm);
      setRulesSheetOpen(false);
    } finally {
      setSavingRules(false);
    }
  };

  const handleDownloadHistoryPng = async () => {
    if (!historyReportRef.current || !selectedHistory) return;
    setExportingHistoryPng(true);
    try {
      const fileName = `Laporan-Gaji-${sanitizeFileName(selectedHistory.periodLabel)}.png`;
      await exportElementToPng(historyReportRef.current, fileName);
      onNotify("Laporan arsip PNG berhasil diunduh!", "success");
    } catch {
      onNotify("Gagal mengunduh ulang gambar PNG.", "error");
    } finally {
      setExportingHistoryPng(false);
    }
  };

  const handleCopyHistoryWa = async () => {
    if (!selectedHistory) return;
    const text = buildWhatsAppSummaryText(
      selectedHistory.periodLabel,
      selectedHistory.records,
      selectedHistory.grandTotal,
    );
    try {
      await navigator.clipboard.writeText(text);
      onNotify("Ringkasan arsip WA disalin!", "success");
    } catch {
      onNotify("Gagal menyalin teks arsip.", "error");
    }
  };

  const handleConfirmDeleteHistory = async () => {
    if (!selectedHistory) return;
    setDeletingHistory(true);
    try {
      await onDeleteHistory(selectedHistory.id, selectedHistory.periodLabel);
      setSelectedHistory(null);
      setConfirmDeleteHistory(false);
    } finally {
      setDeletingHistory(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Bagian 1: Aturan Global Bensin & Uang Makan */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Aturan Global Bensin &amp; Uang Makan
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Berlaku sama untuk semua karyawan (bonus diatur per karyawan di
              tab Karyawan)
            </p>
          </div>
          <button
            type="button"
            disabled={!isFirebaseReady}
            onClick={openRulesSheet}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-800 active:scale-95 disabled:opacity-50"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-400" />
            <span>Ubah Aturan</span>
          </button>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
            <div className="text-[10px] font-medium text-slate-500">
              Bensin Full (6 Hari)
            </div>
            <div className="tabular-nums mt-0.5 text-sm font-extrabold text-emerald-700">
              {formatRupiah(rules.bensinFull)}
            </div>
          </div>

          <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3">
            <div className="text-[10px] font-medium text-amber-800">
              Potongan Bensin / Izin
            </div>
            <div className="tabular-nums mt-0.5 text-sm font-extrabold text-amber-700">
              -{formatRupiah(rules.potonganBensin)}
            </div>
          </div>

          <div className="col-span-2 flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2.5">
            <div>
              <div className="text-[10px] font-semibold text-emerald-900">
                Pengganti Uang Makan / Hari
              </div>
              <div className="text-[10px] text-emerald-700/90">
                Jika karyawan Hadir dan memilih tidak makan di tempat
              </div>
            </div>
            <div className="tabular-nums text-sm font-extrabold text-emerald-700">
              +{formatRupiah(rules.uangMakanHarian)}
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>
            Izin di hari Senin otomatis menghanguskan Bonus masing-masing
            karyawan (Rp 0).
          </span>
        </div>
      </section>

      {/* Bagian 2: Arsip Riwayat Mingguan */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Arsip Riwayat Mingguan
            </h2>
            <p className="text-[11px] text-slate-500">
              Tersimpan permanen &amp; aman di Firebase Firestore
            </p>
          </div>
          <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
            {history.length} Arsip
          </span>
        </div>

        {history.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
              <History className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900">
              Belum Ada Riwayat Tersimpan
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Setelah payroll mingguan selesai, tekan tombol{" "}
              <strong>Simpan ke Riwayat &amp; Mulai Minggu Baru</strong> di tab
              Absensi.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {history.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  setSelectedHistory(entry);
                  setConfirmDeleteHistory(false);
                }}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-slate-300 hover:bg-slate-50/70 active:scale-[0.99]"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900">
                    {entry.periodLabel}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatSavedTimestamp(entry.savedAt)}
                    </span>
                    <span>•</span>
                    <span>{entry.totalEmployees} karyawan</span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <div className="text-right">
                    <div className="tabular-nums text-sm font-extrabold text-emerald-700">
                      {formatRupiah(entry.grandTotal)}
                    </div>
                    <div className="text-[10px] font-medium text-slate-400">
                      Detail &amp; PNG
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Off-screen PNG Template untuk Arsip Riwayat */}
      {selectedHistory ? (
        <BossReportTemplate
          ref={historyReportRef}
          periodLabel={selectedHistory.periodLabel}
          records={selectedHistory.records}
          grandTotal={selectedHistory.grandTotal}
          rules={selectedHistory.rulesSnapshot}
          printedAtLabel={formatSavedTimestamp(selectedHistory.savedAt)}
        />
      ) : null}

      {/* Bottom Sheet Edit Aturan Global Bensin & Uang Makan */}
      <BottomSheet
        open={rulesSheetOpen}
        onClose={() => {
          if (!savingRules) setRulesSheetOpen(false);
        }}
        title="Ubah Aturan Bensin & Uang Makan"
        subtitle="Perubahan langsung diterapkan ke minggu aktif. Bonus & potongan bonus diatur per karyawan di tab Karyawan."
      >
        <form onSubmit={handleSaveRules} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Uang Bensin Full 6 Hari (Rp)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs font-bold text-slate-400">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={formatNumberDots(rulesForm.bensinFull)}
                onChange={(e) =>
                  setRulesForm((prev) => ({
                    ...prev,
                    bensinFull: parseDigits(e.target.value),
                  }))
                }
                className="tabular-nums w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm font-bold text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Potongan Bensin per Hari Izin (Rp)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs font-bold text-slate-400">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={formatNumberDots(rulesForm.potonganBensin)}
                onChange={(e) =>
                  setRulesForm((prev) => ({
                    ...prev,
                    potonganBensin: parseDigits(e.target.value),
                  }))
                }
                className="tabular-nums w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm font-bold text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Pengganti Uang Makan per Hari (Rp)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs font-bold text-slate-400">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={formatNumberDots(rulesForm.uangMakanHarian)}
                onChange={(e) =>
                  setRulesForm((prev) => ({
                    ...prev,
                    uangMakanHarian: parseDigits(e.target.value),
                  }))
                }
                className="tabular-nums w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm font-bold text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Diberikan pada hari Hadir jika karyawan meminta tidak makan di
              tempat.
            </p>
          </div>

          <button
            type="submit"
            disabled={savingRules}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {savingRules ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menyimpan Aturan...</span>
              </>
            ) : (
              <span>Simpan Aturan Global</span>
            )}
          </button>
        </form>
      </BottomSheet>

      {/* Bottom Sheet Detail Arsip Riwayat */}
      <BottomSheet
        open={Boolean(selectedHistory)}
        onClose={() => {
          if (!deletingHistory) {
            setSelectedHistory(null);
            setConfirmDeleteHistory(false);
          }
        }}
        title={
          selectedHistory
            ? `Arsip ${selectedHistory.periodLabel}`
            : "Detail Arsip"
        }
        subtitle={
          selectedHistory
            ? `Disimpan ${formatSavedTimestamp(selectedHistory.savedAt)} • ${selectedHistory.totalEmployees} karyawan`
            : undefined
        }
      >
        {selectedHistory ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#0F172A] p-4 text-white">
              <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Grand Total Transfer Arsip
              </div>
              <div className="tabular-nums mt-1 text-2xl font-extrabold text-emerald-400">
                {formatRupiah(selectedHistory.grandTotal)}
              </div>
              <div className="mt-2 border-t border-slate-800 pt-2 text-[11px] text-slate-300">
                Aturan saat itu: Bensin{" "}
                {formatRupiah(selectedHistory.rulesSnapshot.bensinFull)} (-
                {formatRupiah(selectedHistory.rulesSnapshot.potonganBensin)}
                /izin) • Uang Makan{" "}
                {formatRupiah(selectedHistory.rulesSnapshot.uangMakanHarian)}/hr
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={exportingHistoryPng}
                onClick={() => void handleDownloadHistoryPng()}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {exportingHistoryPng ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4 text-emerald-400" />
                )}
                <span>Download Ulang PNG</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyHistoryWa()}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
              >
                <Copy className="h-4 w-4" />
                <span>Salin Teks WA</span>
              </button>
            </div>

            {/* Daftar Snapshot Karyawan */}
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
              {selectedHistory.records.map((rec, idx) => (
                <div
                  key={`${rec.employeeId}-${idx}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-900">
                      {idx + 1}. {rec.name}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                      <span>
                        {rec.totalHadir + rec.totalIzin === 0
                          ? "Belum diabsen"
                          : `${rec.totalHadir}/6 Hadir`}
                      </span>
                      <span>•</span>
                      <span>Pokok {formatRupiah(rec.gajiPokokBersih)}</span>
                      <span>•</span>
                      <span>Bensin {formatRupiah(rec.bensin)}</span>
                      {(rec.uangMakan ?? 0) > 0 ? (
                        <>
                          <span>•</span>
                          <span className="font-semibold text-emerald-700">
                            Makan +{formatRupiah(rec.uangMakan ?? 0)}
                          </span>
                        </>
                      ) : null}
                      <span>•</span>
                      <span
                        className={
                          rec.bonusStatus === "forfeited"
                            ? "font-bold text-rose-600"
                            : ""
                        }
                      >
                        Bonus{" "}
                        {rec.bonusStatus === "forfeited"
                          ? "Hangus"
                          : formatRupiah(rec.bonus)}
                      </span>
                    </div>
                  </div>
                  <div className="tabular-nums shrink-0 text-xs font-extrabold text-slate-900">
                    {formatRupiah(rec.totalTerima)}
                  </div>
                </div>
              ))}
            </div>

            {/* Hapus Arsip */}
            <div className="border-t border-slate-100 pt-3">
              {!confirmDeleteHistory ? (
                <button
                  type="button"
                  disabled={!isFirebaseReady}
                  onClick={() => setConfirmDeleteHistory(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Hapus Arsip Ini</span>
                </button>
              ) : (
                <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 p-3">
                  <p className="text-center text-xs font-semibold text-rose-800">
                    Hapus permanen arsip{" "}
                    <strong>{selectedHistory.periodLabel}</strong>?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={deletingHistory}
                      onClick={() => setConfirmDeleteHistory(false)}
                      className="rounded-lg border border-slate-300 bg-white py-2 text-xs font-bold text-slate-700"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={deletingHistory}
                      onClick={() => void handleConfirmDeleteHistory()}
                      className="flex items-center justify-center gap-1 rounded-lg bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                    >
                      {deletingHistory ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <span>Ya, Hapus Arsip</span>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </BottomSheet>
    </div>
  );
}

