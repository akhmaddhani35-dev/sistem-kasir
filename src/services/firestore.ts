"use client";

import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  buildPayrollRecord,
  createDefaultAttendance,
  createDefaultMealCash,
  DEFAULT_EMPLOYEE_BONUS,
  DEFAULT_PAYROLL_RULES,
  getCurrentWorkWeekRange,
  normalizeAttendance,
  normalizeMealCash,
  shiftWeekRange,
} from "@/lib/payroll";
import type {
  CurrentWeek,
  Employee,
  EmployeeInput,
  PayrollHistoryEntry,
  PayrollRecordSnapshot,
  PayrollRules,
  RulesSnapshot,
  WeeklyAttendance,
  WeeklyMealCash,
} from "@/types/payroll";

const SETTINGS_COLLECTION = "settings";
const PAYROLL_RULES_DOC_ID = "payroll_rules";
const EMPLOYEES_COLLECTION = "employees";
const CURRENT_WEEK_COLLECTION = "current_week";
const ACTIVE_WEEK_DOC_ID = "active";
const HISTORY_COLLECTION = "payroll_history";

function timestampToIso(value: unknown): string | undefined {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === "string") {
    return value;
  }
  return undefined;
}

function requireDb() {
  if (!db) {
    throw new Error("Firebase Firestore belum dikonfigurasi.");
  }
  return db;
}

export async function ensureInitialDocuments(): Promise<void> {
  const firestore = requireDb();

  const rulesRef = doc(firestore, SETTINGS_COLLECTION, PAYROLL_RULES_DOC_ID);
  const rulesSnap = await getDoc(rulesRef);
  if (!rulesSnap.exists()) {
    await setDoc(rulesRef, {
      ...DEFAULT_PAYROLL_RULES,
      updatedAt: serverTimestamp(),
    });
  }

  const weekRef = doc(firestore, CURRENT_WEEK_COLLECTION, ACTIVE_WEEK_DOC_ID);
  const weekSnap = await getDoc(weekRef);
  if (!weekSnap.exists()) {
    const initialRange = getCurrentWorkWeekRange();
    await setDoc(weekRef, {
      periodLabel: initialRange.periodLabel,
      startDate: initialRange.startDate,
      endDate: initialRange.endDate,
      attendance: {},
      mealCash: {},
      updatedAt: serverTimestamp(),
    });
  }
}

export function subscribePayrollRules(
  onData: (rules: PayrollRules) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const firestore = requireDb();
  const rulesRef = doc(firestore, SETTINGS_COLLECTION, PAYROLL_RULES_DOC_ID);
  return onSnapshot(
    rulesRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData({ ...DEFAULT_PAYROLL_RULES });
        return;
      }
      const data = snapshot.data();
      onData({
        bensinFull:
          typeof data.bensinFull === "number"
            ? data.bensinFull
            : DEFAULT_PAYROLL_RULES.bensinFull,
        potonganBensin:
          typeof data.potonganBensin === "number"
            ? data.potonganBensin
            : DEFAULT_PAYROLL_RULES.potonganBensin,
        uangMakanHarian:
          typeof data.uangMakanHarian === "number"
            ? data.uangMakanHarian
            : DEFAULT_PAYROLL_RULES.uangMakanHarian,
        updatedAt: timestampToIso(data.updatedAt),
      });
    },
    (error) => onError?.(error),
  );
}

export function subscribeEmployees(
  onData: (employees: Employee[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const firestore = requireDb();
  const employeesRef = collection(firestore, EMPLOYEES_COLLECTION);
  return onSnapshot(
    employeesRef,
    (snapshot) => {
      const list: Employee[] = snapshot.docs.map((item) => {
        const data = item.data();
        return {
          id: item.id,
          name: typeof data.name === "string" ? data.name : "",
          position:
            typeof data.position === "string" && data.position.trim()
              ? data.position.trim()
              : undefined,
          weeklySalary:
            typeof data.weeklySalary === "number" ? data.weeklySalary : 0,
          dailyDeduction:
            typeof data.dailyDeduction === "number" ? data.dailyDeduction : 0,
          bonusFull:
            typeof data.bonusFull === "number" && data.bonusFull >= 0
              ? data.bonusFull
              : typeof data.customBonusFull === "number" &&
                  data.customBonusFull >= 0
                ? data.customBonusFull
                : DEFAULT_EMPLOYEE_BONUS.bonusFull,
          bonusDeduction:
            typeof data.bonusDeduction === "number" && data.bonusDeduction >= 0
              ? data.bonusDeduction
              : DEFAULT_EMPLOYEE_BONUS.bonusDeduction,
          bankName:
            typeof data.bankName === "string" && data.bankName.trim()
              ? data.bankName.trim()
              : undefined,
          accountNumber:
            typeof data.accountNumber === "string" && data.accountNumber.trim()
              ? data.accountNumber.trim()
              : undefined,
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        };
      });

      list.sort((a, b) => {
        if (a.createdAt && b.createdAt) {
          return a.createdAt.localeCompare(b.createdAt);
        }
        return a.name.localeCompare(b.name, "id");
      });

      onData(list);
    },
    (error) => onError?.(error),
  );
}

export function subscribeCurrentWeek(
  onData: (week: CurrentWeek) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const firestore = requireDb();
  const weekRef = doc(firestore, CURRENT_WEEK_COLLECTION, ACTIVE_WEEK_DOC_ID);
  return onSnapshot(
    weekRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        const fallback = getCurrentWorkWeekRange();
        onData({
          ...fallback,
          attendance: {},
          mealCash: {},
        });
        return;
      }
      const data = snapshot.data();
      const fallback = getCurrentWorkWeekRange();
      const rawAttendance =
        data.attendance && typeof data.attendance === "object"
          ? (data.attendance as Record<string, Record<string, unknown>>)
          : {};
      const rawMealCash =
        data.mealCash && typeof data.mealCash === "object"
          ? (data.mealCash as Record<string, Record<string, unknown>>)
          : {};

      const attendance: Record<string, WeeklyAttendance> = {};
      for (const [empId, days] of Object.entries(rawAttendance)) {
        attendance[empId] = normalizeAttendance(days);
      }

      const mealCash: Record<string, WeeklyMealCash> = {};
      for (const [empId, days] of Object.entries(rawMealCash)) {
        mealCash[empId] = normalizeMealCash(days, attendance[empId]);
      }

      onData({
        periodLabel:
          typeof data.periodLabel === "string" && data.periodLabel.trim()
            ? data.periodLabel
            : fallback.periodLabel,
        startDate:
          typeof data.startDate === "string" && data.startDate.trim()
            ? data.startDate
            : fallback.startDate,
        endDate:
          typeof data.endDate === "string" && data.endDate.trim()
            ? data.endDate
            : fallback.endDate,
        attendance,
        mealCash,
        updatedAt: timestampToIso(data.updatedAt),
      });
    },
    (error) => onError?.(error),
  );
}

export function subscribePayrollHistory(
  onData: (entries: PayrollHistoryEntry[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const firestore = requireDb();
  const historyQuery = query(
    collection(firestore, HISTORY_COLLECTION),
    orderBy("savedAt", "desc"),
  );
  return onSnapshot(
    historyQuery,
    (snapshot) => {
      const entries: PayrollHistoryEntry[] = snapshot.docs.map((item) => {
        const data = item.data();
        const rawRules =
          data.rulesSnapshot && typeof data.rulesSnapshot === "object"
            ? (data.rulesSnapshot as Partial<RulesSnapshot>)
            : {};
        const rawRecords = Array.isArray(data.records)
          ? (data.records as PayrollRecordSnapshot[])
          : [];

        return {
          id: item.id,
          periodLabel:
            typeof data.periodLabel === "string" ? data.periodLabel : "-",
          startDate: typeof data.startDate === "string" ? data.startDate : "",
          endDate: typeof data.endDate === "string" ? data.endDate : "",
          savedAt: timestampToIso(data.savedAt) ?? new Date().toISOString(),
          rulesSnapshot: {
            bensinFull:
              typeof rawRules.bensinFull === "number"
                ? rawRules.bensinFull
                : DEFAULT_PAYROLL_RULES.bensinFull,
            potonganBensin:
              typeof rawRules.potonganBensin === "number"
                ? rawRules.potonganBensin
                : DEFAULT_PAYROLL_RULES.potonganBensin,
            uangMakanHarian:
              typeof rawRules.uangMakanHarian === "number"
                ? rawRules.uangMakanHarian
                : DEFAULT_PAYROLL_RULES.uangMakanHarian,
          },
          totalEmployees:
            typeof data.totalEmployees === "number"
              ? data.totalEmployees
              : rawRecords.length,
          grandTotal:
            typeof data.grandTotal === "number" ? data.grandTotal : 0,
          records: rawRecords.map((rec) => {
            const normalizedAtt = normalizeAttendance(rec.attendance);
            return {
              ...rec,
              attendance: normalizedAtt,
              mealCash: normalizeMealCash(rec.mealCash, normalizedAtt),
              totalUangMakanHari:
                typeof rec.totalUangMakanHari === "number"
                  ? rec.totalUangMakanHari
                  : 0,
              uangMakan:
                typeof rec.uangMakan === "number" ? rec.uangMakan : 0,
            };
          }),
        };
      });
      onData(entries);
    },
    (error) => onError?.(error),
  );
}

export async function updatePayrollRules(rules: RulesSnapshot): Promise<void> {
  const firestore = requireDb();
  const rulesRef = doc(firestore, SETTINGS_COLLECTION, PAYROLL_RULES_DOC_ID);
  await setDoc(
    rulesRef,
    {
      bensinFull: Math.max(0, Math.round(rules.bensinFull)),
      potonganBensin: Math.max(0, Math.round(rules.potonganBensin)),
      uangMakanHarian: Math.max(0, Math.round(rules.uangMakanHarian)),
      bonusFull: deleteField(),
      potonganBonus: deleteField(),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function createEmployee(input: EmployeeInput): Promise<string> {
  const firestore = requireDb();
  const payload = {
    name: input.name.trim(),
    position: input.position?.trim() || "",
    weeklySalary: Math.max(0, Math.round(input.weeklySalary)),
    dailyDeduction: Math.max(0, Math.round(input.dailyDeduction)),
    bonusFull: Math.max(0, Math.round(input.bonusFull)),
    bonusDeduction: Math.max(0, Math.round(input.bonusDeduction)),
    bankName: input.bankName?.trim() || "",
    accountNumber: input.accountNumber?.trim() || "",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const docRef = await addDoc(
    collection(firestore, EMPLOYEES_COLLECTION),
    payload,
  );
  return docRef.id;
}

export async function updateEmployee(
  employeeId: string,
  input: EmployeeInput,
): Promise<void> {
  const firestore = requireDb();
  const empRef = doc(firestore, EMPLOYEES_COLLECTION, employeeId);
  await updateDoc(empRef, {
    name: input.name.trim(),
    position: input.position?.trim() || "",
    weeklySalary: Math.max(0, Math.round(input.weeklySalary)),
    dailyDeduction: Math.max(0, Math.round(input.dailyDeduction)),
    bonusFull: Math.max(0, Math.round(input.bonusFull)),
    bonusDeduction: Math.max(0, Math.round(input.bonusDeduction)),
    customBonusFull: deleteField(),
    bankName: input.bankName?.trim() || "",
    accountNumber: input.accountNumber?.trim() || "",
    updatedAt: serverTimestamp(),
  });
}

export async function deleteEmployee(employeeId: string): Promise<void> {
  const firestore = requireDb();
  const batch = writeBatch(firestore);
  batch.delete(doc(firestore, EMPLOYEES_COLLECTION, employeeId));
  const weekRef = doc(firestore, CURRENT_WEEK_COLLECTION, ACTIVE_WEEK_DOC_ID);
  batch.set(
    weekRef,
    {
      attendance: {
        [employeeId]: deleteField(),
      },
      mealCash: {
        [employeeId]: deleteField(),
      },
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
  await batch.commit();
}

export async function saveEmployeeAttendance(
  employeeId: string,
  attendance: WeeklyAttendance,
  mealCash: WeeklyMealCash,
): Promise<void> {
  const firestore = requireDb();
  const weekRef = doc(firestore, CURRENT_WEEK_COLLECTION, ACTIVE_WEEK_DOC_ID);
  const normalizedAtt = normalizeAttendance(attendance);
  const normalizedMeal = normalizeMealCash(mealCash, normalizedAtt);
  await setDoc(
    weekRef,
    {
      attendance: {
        [employeeId]: normalizedAtt,
      },
      mealCash: {
        [employeeId]: normalizedMeal,
      },
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function updateCurrentWeekPeriod(
  startDate: string,
  endDate: string,
  periodLabel: string,
): Promise<void> {
  const firestore = requireDb();
  const weekRef = doc(firestore, CURRENT_WEEK_COLLECTION, ACTIVE_WEEK_DOC_ID);
  await setDoc(
    weekRef,
    {
      startDate,
      endDate,
      periodLabel,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function clearCurrentWeekAttendance(): Promise<void> {
  const firestore = requireDb();
  const weekRef = doc(firestore, CURRENT_WEEK_COLLECTION, ACTIVE_WEEK_DOC_ID);
  await setDoc(
    weekRef,
    {
      attendance: {},
      mealCash: {},
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function closeWeekAndStartNew(params: {
  currentWeek: CurrentWeek;
  employees: Employee[];
  rules: RulesSnapshot;
}): Promise<{ nextPeriodLabel: string; historyId: string }> {
  const firestore = requireDb();
  const { currentWeek, employees, rules } = params;

  const records = employees.map((emp) =>
    buildPayrollRecord(
      emp,
      currentWeek.attendance[emp.id],
      rules,
      currentWeek.mealCash[emp.id],
    ),
  );
  const grandTotal = records.reduce((sum, item) => sum + item.totalTerima, 0);

  const nextRange = shiftWeekRange(
    currentWeek.startDate,
    currentWeek.endDate,
    7,
  );
  const resetAttendance: Record<string, WeeklyAttendance> = {};
  const resetMealCash: Record<string, WeeklyMealCash> = {};
  for (const emp of employees) {
    resetAttendance[emp.id] = createDefaultAttendance();
    resetMealCash[emp.id] = createDefaultMealCash();
  }

  const batch = writeBatch(firestore);
  const historyRef = doc(collection(firestore, HISTORY_COLLECTION));
  batch.set(historyRef, {
    periodLabel: currentWeek.periodLabel,
    startDate: currentWeek.startDate,
    endDate: currentWeek.endDate,
    savedAt: serverTimestamp(),
    rulesSnapshot: {
      bensinFull: rules.bensinFull,
      potonganBensin: rules.potonganBensin,
      uangMakanHarian: rules.uangMakanHarian,
    },
    totalEmployees: records.length,
    grandTotal,
    records,
  });

  const weekRef = doc(firestore, CURRENT_WEEK_COLLECTION, ACTIVE_WEEK_DOC_ID);
  batch.set(weekRef, {
    periodLabel: nextRange.periodLabel,
    startDate: nextRange.startDate,
    endDate: nextRange.endDate,
    attendance: resetAttendance,
    mealCash: resetMealCash,
    updatedAt: serverTimestamp(),
  });

  await batch.commit();

  return {
    nextPeriodLabel: nextRange.periodLabel,
    historyId: historyRef.id,
  };
}

export async function deletePayrollHistory(historyId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, HISTORY_COLLECTION, historyId));
}

