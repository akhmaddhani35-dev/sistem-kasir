import type {
  BonusStatus,
  DayAttendanceValue,
  DayKey,
  Employee,
  PayrollCalculation,
  PayrollRecordSnapshot,
  PayrollRules,
  RulesSnapshot,
  WeeklyAttendance,
  WeeklyMealCash,
} from "@/types/payroll";

export const WORK_DAYS: ReadonlyArray<{
  key: DayKey;
  short: string;
  full: string;
}> = [
  { key: "mon", short: "Sen", full: "Senin" },
  { key: "tue", short: "Sel", full: "Selasa" },
  { key: "wed", short: "Rab", full: "Rabu" },
  { key: "thu", short: "Kam", full: "Kamis" },
  { key: "fri", short: "Jum", full: "Jumat" },
  { key: "sat", short: "Sab", full: "Sabtu" },
];

export const DEFAULT_PAYROLL_RULES: RulesSnapshot = {
  uangMakanHarian: 12500,
};

export const DEFAULT_EMPLOYEE_BENSIN = {
  bensinFull: 30000,
  bensinDeduction: 5000,
};

export const DEFAULT_EMPLOYEE_BONUS = {
  bonusFull: 50000,
  bonusDeduction: 10000,
};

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

export function createDefaultAttendance(): WeeklyAttendance {
  return {
    mon: "",
    tue: "",
    wed: "",
    thu: "",
    fri: "",
    sat: "",
  };
}

export function createDefaultMealCash(): WeeklyMealCash {
  return {
    mon: false,
    tue: false,
    wed: false,
    thu: false,
    fri: false,
    sat: false,
  };
}

export function normalizeAttendance(
  raw?: Partial<Record<DayKey, unknown>> | null,
): WeeklyAttendance {
  const result = createDefaultAttendance();
  if (!raw) return result;
  for (const { key } of WORK_DAYS) {
    if (raw[key] === "H") {
      result[key] = "H";
    } else if (raw[key] === "I") {
      result[key] = "I";
    } else {
      result[key] = "";
    }
  }
  return result;
}

export function normalizeMealCash(
  raw?: Partial<Record<DayKey, unknown>> | null,
  attendance?: WeeklyAttendance,
): WeeklyMealCash {
  const result = createDefaultMealCash();
  if (!raw) return result;
  for (const { key } of WORK_DAYS) {
    const isHadir = attendance ? attendance[key] === "H" : true;
    result[key] = isHadir && raw[key] === true;
  }
  return result;
}

export function cycleAttendanceValue(
  status: DayAttendanceValue,
): DayAttendanceValue {
  if (status === "") return "H";
  if (status === "H") return "I";
  return "";
}

function toNonNegativeNumber(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num);
}

export function calculateEmployeePayroll(
  employee: Pick<
    Employee,
    | "weeklySalary"
    | "dailyDeduction"
    | "bensinFull"
    | "bensinDeduction"
    | "bonusFull"
    | "bonusDeduction"
  >,
  attendance: WeeklyAttendance,
  rules: Pick<PayrollRules, "uangMakanHarian">,
  mealCash?: Partial<Record<DayKey, unknown>> | null,
): PayrollCalculation {
  const normalized = normalizeAttendance(attendance);
  const normalizedMealCash = normalizeMealCash(mealCash, normalized);

  const weeklySalary = toNonNegativeNumber(employee.weeklySalary);
  const dailyDeduction = toNonNegativeNumber(employee.dailyDeduction);
  const bensinFull = toNonNegativeNumber(employee.bensinFull);
  const bensinDeduction = toNonNegativeNumber(employee.bensinDeduction);
  const bonusFull = toNonNegativeNumber(employee.bonusFull);
  const bonusDeduction = toNonNegativeNumber(employee.bonusDeduction);
  const uangMakanHarian = toNonNegativeNumber(rules.uangMakanHarian);

  let totalHadir = 0;
  let totalIzin = 0;
  let totalUangMakanHari = 0;
  for (const { key } of WORK_DAYS) {
    if (normalized[key] === "H") {
      totalHadir += 1;
      if (normalizedMealCash[key]) {
        totalUangMakanHari += 1;
      }
    } else if (normalized[key] === "I") {
      totalIzin += 1;
    }
  }

  const totalBelumDicatat = WORK_DAYS.length - totalHadir - totalIzin;
  const hasAnyAttendance = totalHadir + totalIzin > 0;
  const isSeninIzin = normalized.mon === "I";

  if (totalHadir === 0) {
    return {
      totalHadir: 0,
      totalIzin,
      totalBelumDicatat,
      hasAnyAttendance,
      isSeninIzin,
      weeklySalary,
      dailyDeduction,
      bensinFull,
      bensinDeduction,
      bonusFull,
      bonusDeduction,
      gajiPokokBersih: 0,
      potonganPokok: 0,
      bensin: 0,
      potonganBensinTotal: 0,
      totalUangMakanHari: 0,
      uangMakan: 0,
      bonus: 0,
      potonganBonusTotal: 0,
      bonusStatus: isSeninIzin ? "forfeited" : "pending",
      bonusLabel: isSeninIzin ? "Hangus (Izin Senin)" : "Belum hadir",
      totalPotongan: 0,
      totalTerima: 0,
    };
  }

  const totalTidakHadir = WORK_DAYS.length - totalHadir;
  const isSeninHadir = normalized.mon === "H";

  const gajiPokokBersih = Math.max(
    0,
    weeklySalary - totalTidakHadir * dailyDeduction,
  );
  const bensin = Math.max(0, bensinFull - totalTidakHadir * bensinDeduction);
  const uangMakan = totalUangMakanHari * uangMakanHarian;

  let bonus = 0;
  let bonusStatus: BonusStatus = "full";
  let bonusLabel = "Full";

  if (isSeninIzin) {
    bonus = 0;
    bonusStatus = "forfeited";
    bonusLabel = "Hangus (Izin Senin)";
  } else if (totalHadir === WORK_DAYS.length) {
    bonus = bonusFull;
    bonusStatus = "full";
    bonusLabel = "Full";
  } else {
    const baseBonus = Math.max(0, bonusFull - totalTidakHadir * bonusDeduction);
    const earnedByHadir = Math.min(bonusFull, totalHadir * bonusDeduction);
    const progressiveBonus = Math.max(baseBonus, earnedByHadir);
    const maxAfterIzin = Math.max(0, bonusFull - totalIzin * bonusDeduction);
    const minMondayFloor =
      isSeninHadir && bonusFull > 0
        ? Math.min(bonusFull, bonusDeduction > 0 ? bonusDeduction : bonusFull)
        : 0;
    const computedBonus =
      bonusDeduction > 0
        ? Math.min(progressiveBonus, Math.max(minMondayFloor, maxAfterIzin))
        : bonusFull;
    bonus = Math.max(0, Math.min(bonusFull, computedBonus));

    if (totalIzin > 0) {
      bonusStatus = "reduced";
      bonusLabel = "Terpotong";
    } else if (bonus >= bonusFull && bonusFull > 0) {
      bonusStatus = "full";
      bonusLabel = "Full";
    } else {
      bonusStatus = "progress";
      bonusLabel = `Berjalan (${totalHadir}/6)`;
    }
  }

  const potonganPokok = Math.max(0, weeklySalary - gajiPokokBersih);
  const potonganBensinTotal = Math.max(0, bensinFull - bensin);
  const potonganBonusTotal = Math.max(0, bonusFull - bonus);
  const totalPotongan =
    potonganPokok + potonganBensinTotal + potonganBonusTotal;
  const totalTerima = gajiPokokBersih + bensin + uangMakan + bonus;

  return {
    totalHadir,
    totalIzin,
    totalBelumDicatat,
    hasAnyAttendance: true,
    isSeninIzin,
    weeklySalary,
    dailyDeduction,
    bensinFull,
    bensinDeduction,
    bonusFull,
    bonusDeduction,
    gajiPokokBersih,
    potonganPokok,
    bensin,
    potonganBensinTotal,
    totalUangMakanHari,
    uangMakan,
    bonus,
    potonganBonusTotal,
    bonusStatus,
    bonusLabel,
    totalPotongan,
    totalTerima,
  };
}

export function buildPayrollRecord(
  employee: Employee,
  attendance: WeeklyAttendance | undefined,
  rules: RulesSnapshot,
  mealCash?: WeeklyMealCash | undefined,
): PayrollRecordSnapshot {
  const normalized = normalizeAttendance(attendance);
  const normalizedMealCash = normalizeMealCash(mealCash, normalized);
  const calc = calculateEmployeePayroll(
    employee,
    normalized,
    rules,
    normalizedMealCash,
  );
  return {
    employeeId: employee.id,
    name: employee.name,
    ...(employee.position ? { position: employee.position } : {}),
    ...(employee.bankName ? { bankName: employee.bankName } : {}),
    ...(employee.accountNumber ? { accountNumber: employee.accountNumber } : {}),
    attendance: normalized,
    mealCash: normalizedMealCash,
    totalHadir: calc.totalHadir,
    totalIzin: calc.totalIzin,
    totalBelumDicatat: calc.totalBelumDicatat,
    hasAnyAttendance: calc.hasAnyAttendance,
    isSeninIzin: calc.isSeninIzin,
    weeklySalary: calc.weeklySalary,
    dailyDeduction: calc.dailyDeduction,
    bensinFull: calc.bensinFull,
    bensinDeduction: calc.bensinDeduction,
    bonusFull: calc.bonusFull,
    bonusDeduction: calc.bonusDeduction,
    gajiPokokBersih: calc.gajiPokokBersih,
    bensin: calc.bensin,
    totalUangMakanHari: calc.totalUangMakanHari,
    uangMakan: calc.uangMakan,
    bonus: calc.bonus,
    bonusStatus: calc.bonusStatus,
    totalTerima: calc.totalTerima,
  };
}

export function getBonusLabel(status: BonusStatus): string {
  if (status === "pending") return "Belum hadir";
  if (status === "progress") return "Berjalan";
  if (status === "forfeited") return "Hangus (Izin Senin)";
  if (status === "reduced") return "Terpotong";
  return "Full";
}

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const prefix = safe < 0 ? "-Rp " : "Rp ";
  const formatted = Math.abs(safe)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${prefix}${formatted}`;
}

export function formatNumberDots(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function parseDigits(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return 0;
  return Number.parseInt(digits, 10) || 0;
}

export function formatDateYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateYMD(ymd: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day, 12, 0, 0, 0);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function formatPeriodLabel(startDate: string, endDate: string): string {
  const start = parseDateYMD(startDate);
  const end = parseDateYMD(endDate);
  if (!start || !end) {
    return `${startDate} – ${endDate}`;
  }
  const sDay = String(start.getDate()).padStart(2, "0");
  const sMonth = SHORT_MONTHS_ID[start.getMonth()];
  const sYear = start.getFullYear();

  const eDay = String(end.getDate()).padStart(2, "0");
  const eMonth = SHORT_MONTHS_ID[end.getMonth()];
  const eYear = end.getFullYear();

  if (sYear === eYear) {
    return `${sDay} ${sMonth} – ${eDay} ${eMonth} ${eYear}`;
  }
  return `${sDay} ${sMonth} ${sYear} – ${eDay} ${eMonth} ${eYear}`;
}

export function getCurrentWorkWeekRange(reference: Date = new Date()): {
  startDate: string;
  endDate: string;
  periodLabel: string;
} {
  const local = new Date(
    reference.getFullYear(),
    reference.getMonth(),
    reference.getDate(),
    12,
    0,
    0,
    0,
  );
  const dayOfWeek = local.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(local);
  monday.setDate(local.getDate() + diffToMonday);

  const saturday = new Date(monday);
  saturday.setDate(monday.getDate() + 5);

  const startDate = formatDateYMD(monday);
  const endDate = formatDateYMD(saturday);

  return {
    startDate,
    endDate,
    periodLabel: formatPeriodLabel(startDate, endDate),
  };
}

export function shiftWeekRange(
  startDate: string,
  endDate: string,
  daysOffset = 7,
): { startDate: string; endDate: string; periodLabel: string } {
  const start = parseDateYMD(startDate);
  const end = parseDateYMD(endDate);
  if (!start || !end) {
    return getCurrentWorkWeekRange();
  }
  start.setDate(start.getDate() + daysOffset);
  end.setDate(end.getDate() + daysOffset);
  const nextStart = formatDateYMD(start);
  const nextEnd = formatDateYMD(end);
  return {
    startDate: nextStart,
    endDate: nextEnd,
    periodLabel: formatPeriodLabel(nextStart, nextEnd),
  };
}

export function sanitizeFileName(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[–—]/g, "-")
    .replace(/[^a-zA-Z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function formatSavedTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  const day = String(date.getDate()).padStart(2, "0");
  const month = SHORT_MONTHS_ID[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${day} ${month} ${year}, ${hours}:${minutes}`;
}

export function buildWhatsAppSummaryText(
  periodLabel: string,
  records: PayrollRecordSnapshot[],
  grandTotal: number,
): string {
  const lines: string[] = [
    `*LAPORAN GAJI MINGGUAN*`,
    `Periode: ${periodLabel}`,
    `Jumlah Karyawan: ${records.length} orang`,
    `--------------------------------`,
  ];

  records.forEach((rec, index) => {
    const bankLine =
      rec.bankName || rec.accountNumber
        ? `   ${[rec.bankName, rec.accountNumber].filter(Boolean).join(" • ")}`
        : "   (Tunai / Belum ada rekening)";
    const recorded = rec.totalHadir + rec.totalIzin > 0;
    const mealNote =
      (rec.uangMakan ?? 0) > 0
        ? ` • Uang makan ${rec.totalUangMakanHari ?? 0}h (+${formatRupiah(rec.uangMakan ?? 0)})`
        : "";
    const statusLine = !recorded
      ? "   Belum ada absensi"
      : rec.isSeninIzin
        ? `   Hadir ${rec.totalHadir}/6 • Bonus Hangus (Izin Senin)${mealNote}`
        : rec.totalIzin > 0
          ? `   Hadir ${rec.totalHadir}/6 • Izin ${rec.totalIzin} hari${mealNote}`
          : rec.totalHadir === 6
            ? `   Hadir 6/6 • Full${mealNote}`
            : `   Hadir ${rec.totalHadir}/6${mealNote}`;

    lines.push(
      `${index + 1}. *${rec.name}* — *${formatRupiah(rec.totalTerima)}*`,
    );
    lines.push(bankLine);
    lines.push(statusLine);
  });

  lines.push(`--------------------------------`);
  lines.push(`*TOTAL TRANSFER: ${formatRupiah(grandTotal)}*`);

  return lines.join("\n");
}
