"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatDateYMD, parseDateYMD } from "@/lib/payroll";

const FULL_MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const SHORT_MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

const WEEKDAYS_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

interface IndonesianCalendarProps {
  startDate: string;
  endDate: string;
  onChangeRange: (startDate: string, endDate: string) => void;
}

function formatReadableDateID(ymd: string): string {
  const parsed = parseDateYMD(ymd);
  if (!parsed) return "Pilih tanggal";
  const day = String(parsed.getDate()).padStart(2, "0");
  const month = SHORT_MONTHS_ID[parsed.getMonth()];
  const year = parsed.getFullYear();
  return `${day} ${month} ${year}`;
}

export function IndonesianCalendar({
  startDate,
  endDate,
  onChangeRange,
}: IndonesianCalendarProps) {
  const initialRef = parseDateYMD(startDate) ?? new Date();
  const [viewYear, setViewYear] = useState(initialRef.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialRef.getMonth());
  const [selectingField, setSelectingField] = useState<"start" | "end">(
    "start",
  );

  const todayYMD = useMemo(() => formatDateYMD(new Date()), []);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1, 12, 0, 0, 0);
    // Konversi getDay() (0=Min..6=Sab) ke indeks mulai Senin (0=Sen..6=Min)
    const leadingEmpty = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{ ymd: string; dayNumber: number } | null> = [];
    for (let i = 0; i < leadingEmpty; i += 1) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const date = new Date(viewYear, viewMonth, d, 12, 0, 0, 0);
      cells.push({ ymd: formatDateYMD(date), dayNumber: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDate = (ymd: string) => {
    const clicked = parseDateYMD(ymd);
    if (!clicked) return;

    if (selectingField === "start") {
      // Otomatis set selesai +5 hari (Senin-Sabtu) agar pilih 1 minggu kerja cukup 1 ketuk
      const autoEnd = new Date(clicked);
      autoEnd.setDate(clicked.getDate() + 5);
      onChangeRange(ymd, formatDateYMD(autoEnd));
      setSelectingField("end");
      return;
    }

    // Mode memilih tanggal selesai
    if (startDate && ymd < startDate) {
      onChangeRange(ymd, startDate);
    } else {
      onChangeRange(startDate || ymd, ymd);
    }
    setSelectingField("start");
  };

  const focusField = (field: "start" | "end") => {
    setSelectingField(field);
    const target = parseDateYMD(field === "start" ? startDate : endDate);
    if (target) {
      setViewYear(target.getFullYear());
      setViewMonth(target.getMonth());
    }
  };

  return (
    <div className="space-y-3">
      {/* Selector Tanggal Mulai & Selesai */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => focusField("start")}
          className={`rounded-xl border px-3 py-2 text-left transition ${
            selectingField === "start"
              ? "border-slate-900 bg-slate-900 text-white shadow-xs"
              : "border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300"
          }`}
        >
          <div
            className={`text-[10px] font-semibold ${
              selectingField === "start" ? "text-emerald-300" : "text-slate-500"
            }`}
          >
            Tanggal Mulai (Senin)
          </div>
          <div className="mt-0.5 text-xs font-extrabold">
            {formatReadableDateID(startDate)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => focusField("end")}
          className={`rounded-xl border px-3 py-2 text-left transition ${
            selectingField === "end"
              ? "border-slate-900 bg-slate-900 text-white shadow-xs"
              : "border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300"
          }`}
        >
          <div
            className={`text-[10px] font-semibold ${
              selectingField === "end" ? "text-emerald-300" : "text-slate-500"
            }`}
          >
            Tanggal Selesai (Sabtu)
          </div>
          <div className="mt-0.5 text-xs font-extrabold">
            {formatReadableDateID(endDate)}
          </div>
        </button>
      </div>

      {/* Kalender Bulanan Bahasa Indonesia */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        <div className="mb-2.5 flex items-center justify-between">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Bulan sebelumnya"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="text-sm font-extrabold text-slate-900">
            {FULL_MONTHS_ID[viewMonth]} {viewYear}
          </div>

          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Bulan berikutnya"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 active:scale-95"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Nama Hari Bahasa Indonesia (Mulai Senin) */}
        <div className="mb-1 grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS_ID.map((dayName, idx) => (
            <div
              key={dayName}
              className={`py-1 text-[10px] font-bold ${
                idx === 6 ? "text-rose-500" : "text-slate-500"
              }`}
            >
              {dayName}
            </div>
          ))}
        </div>

        {/* Grid Tanggal */}
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell, index) => {
            if (!cell) {
              return <div key={`empty-${index}`} className="h-9" />;
            }

            const isStart = cell.ymd === startDate;
            const isEnd = cell.ymd === endDate;
            const isInRange =
              Boolean(startDate && endDate) &&
              cell.ymd > startDate &&
              cell.ymd < endDate;
            const isToday = cell.ymd === todayYMD;
            const isSunday = index % 7 === 6;

            let cellStyle =
              "bg-transparent text-slate-700 hover:bg-slate-100";
            if (isSunday) {
              cellStyle = "bg-transparent text-rose-500 hover:bg-rose-50";
            }
            if (isInRange) {
              cellStyle =
                "bg-emerald-50 font-semibold text-emerald-800 hover:bg-emerald-100";
            }
            if (isStart || isEnd) {
              cellStyle =
                "bg-slate-900 font-extrabold text-white shadow-xs hover:bg-slate-800";
            }

            return (
              <button
                key={cell.ymd}
                type="button"
                onClick={() => handleSelectDate(cell.ymd)}
                className={`relative flex h-9 items-center justify-center rounded-lg text-xs transition active:scale-95 ${cellStyle}`}
              >
                <span className="tabular-nums">{cell.dayNumber}</span>
                {isToday ? (
                  <span
                    className={`absolute bottom-1 h-1 w-1 rounded-full ${
                      isStart || isEnd ? "bg-emerald-400" : "bg-emerald-600"
                    }`}
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        <p className="mt-2.5 text-center text-[10px] text-slate-500">
          {selectingField === "start"
            ? "Ketuk tanggal mulai (otomatis pilih 6 hari Sen–Sab)"
            : "Ketuk tanggal selesai jika ingin ubah akhir periode"}
        </p>
      </div>
    </div>
  );
}

