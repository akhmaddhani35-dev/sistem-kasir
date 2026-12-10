export type AttendanceStatus = "H" | "I";

export type DayAttendanceValue = AttendanceStatus | "";

export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat";

export type WeeklyAttendance = Record<DayKey, DayAttendanceValue>;

export interface PayrollRules {
  bensinFull: number;
  potonganBensin: number;
  updatedAt?: string;
}

export type RulesSnapshot = Pick<
  PayrollRules,
  "bensinFull" | "potonganBensin"
>;

export interface Employee {
  id: string;
  name: string;
  position?: string;
  weeklySalary: number;
  dailyDeduction: number;
  bonusFull: number;
  bonusDeduction: number;
  bankName?: string;
  accountNumber?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface EmployeeInput {
  name: string;
  position?: string;
  weeklySalary: number;
  dailyDeduction: number;
  bonusFull: number;
  bonusDeduction: number;
  bankName?: string;
  accountNumber?: string;
}

export interface CurrentWeek {
  periodLabel: string;
  startDate: string;
  endDate: string;
  attendance: Record<string, WeeklyAttendance>;
  updatedAt?: string;
}

export type BonusStatus =
  | "pending"
  | "progress"
  | "full"
  | "reduced"
  | "forfeited";

export interface PayrollCalculation {
  totalHadir: number;
  totalIzin: number;
  totalBelumDicatat: number;
  hasAnyAttendance: boolean;
  isSeninIzin: boolean;
  weeklySalary: number;
  dailyDeduction: number;
  bonusFull: number;
  bonusDeduction: number;
  gajiPokokBersih: number;
  potonganPokok: number;
  bensin: number;
  potonganBensinTotal: number;
  bonus: number;
  potonganBonusTotal: number;
  bonusStatus: BonusStatus;
  bonusLabel: string;
  totalPotongan: number;
  totalTerima: number;
}

export interface PayrollRecordSnapshot {
  employeeId: string;
  name: string;
  position?: string;
  bankName?: string;
  accountNumber?: string;
  attendance: WeeklyAttendance;
  totalHadir: number;
  totalIzin: number;
  totalBelumDicatat?: number;
  hasAnyAttendance?: boolean;
  isSeninIzin: boolean;
  weeklySalary: number;
  dailyDeduction: number;
  bonusFull?: number;
  bonusDeduction?: number;
  gajiPokokBersih: number;
  bensin: number;
  bonus: number;
  bonusStatus: BonusStatus;
  totalTerima: number;
}

export interface PayrollHistoryEntry {
  id: string;
  periodLabel: string;
  startDate: string;
  endDate: string;
  savedAt: string;
  rulesSnapshot: RulesSnapshot;
  totalEmployees: number;
  grandTotal: number;
  records: PayrollRecordSnapshot[];
}

export type TabId = "attendance" | "report" | "employees" | "history";

export type SyncStatus =
  | "connecting"
  | "synced"
  | "unconfigured"
  | "error";

export interface ToastMessage {
  id: number;
  text: string;
  tone: "success" | "warning" | "error" | "info";
}
