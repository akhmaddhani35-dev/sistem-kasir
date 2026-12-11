"use client";

import { forwardRef } from "react";
import { formatRupiah, getBonusLabel, WORK_DAYS } from "@/lib/payroll";
import type { PayrollRecordSnapshot, RulesSnapshot } from "@/types/payroll";

interface EmployeeSlipTemplateProps {
  periodLabel: string;
  record: PayrollRecordSnapshot | null;
  rules: RulesSnapshot;
}

export const EmployeeSlipTemplate = forwardRef<
  HTMLDivElement,
  EmployeeSlipTemplateProps
>(function EmployeeSlipTemplate({ periodLabel, record, rules }, ref) {
  if (!record) return null;

  const hasAttendanceHadir = record.totalHadir > 0;
  const totalTidakHadir = WORK_DAYS.length - record.totalHadir;
  const totalBelumDicatat = Math.max(
    0,
    WORK_DAYS.length - record.totalHadir - record.totalIzin,
  );
  const potonganPokok = hasAttendanceHadir
    ? Math.max(0, record.weeklySalary - record.gajiPokokBersih)
    : 0;
  const effectiveBensinFull =
    typeof record.bensinFull === "number" ? record.bensinFull : record.bensin;
  const potonganBensin = hasAttendanceHadir
    ? Math.max(0, effectiveBensinFull - record.bensin)
    : 0;
  const effectiveBonusFull =
    typeof record.bonusFull === "number" ? record.bonusFull : record.bonus;
  const potonganBonus = hasAttendanceHadir
    ? Math.max(0, effectiveBonusFull - record.bonus)
    : 0;
  const totalPotongan = potonganPokok + potonganBensin + potonganBonus;
  const bankLine = [record.bankName, record.accountNumber]
    .filter(Boolean)
    .join(" • ");

  return (
    <div
      style={{
        position: "fixed",
        left: "-9999px",
        top: 0,
        width: "520px",
        pointerEvents: "none",
        zIndex: -1,
      }}
      aria-hidden="true"
    >
      <div
        ref={ref}
        style={{
          width: "520px",
          backgroundColor: "#FFFFFF",
          color: "#0F172A",
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          padding: "24px",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            backgroundColor: "#0F172A",
            color: "#FFFFFF",
            borderRadius: "14px",
            padding: "18px 20px",
            marginBottom: "18px",
          }}
        >
          <div
            style={{
              fontSize: "10px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#34D399",
            }}
          >
            CEO Najwa • Slip Gaji Mingguan
          </div>
          <div
            style={{
              fontSize: "20px",
              fontWeight: 800,
              marginTop: "4px",
            }}
          >
            {record.name}
          </div>
          <div style={{ fontSize: "12px", color: "#CBD5E1", marginTop: "3px" }}>
            {record.position ? `${record.position} • ` : ""}
            Periode {periodLabel}
          </div>
          {bankLine ? (
            <div
              style={{
                fontSize: "11px",
                color: "#94A3B8",
                marginTop: "4px",
              }}
            >
              Rekening: {bankLine}
            </div>
          ) : null}
        </div>

        {/* Kehadiran 6 Hari */}
        <div
          style={{
            backgroundColor: "#F8FAFC",
            border: "1px solid #E2E8F0",
            borderRadius: "12px",
            padding: "12px 14px",
            marginBottom: "16px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "11px",
              fontWeight: 700,
              color: "#475569",
              marginBottom: "8px",
            }}
          >
            <span>REKAP KEHADIRAN</span>
            <span>
              {record.totalHadir}/6 Hadir
              {record.totalIzin > 0 ? ` • ${record.totalIzin} Izin` : ""}
            </span>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(6, 1fr)",
              gap: "6px",
            }}
          >
            {WORK_DAYS.map(({ key, short }) => {
              const status = record.attendance[key];
              const isMealCash =
                status === "H" && Boolean(record.mealCash?.[key]);
              const isSeninIzin = key === "mon" && status === "I";
              return (
                <div
                  key={key}
                  style={{
                    borderRadius: "8px",
                    padding: "6px 0",
                    textAlign: "center",
                    border:
                      status === ""
                        ? "1px dashed #CBD5E1"
                        : `1px solid ${
                            isMealCash
                              ? "#34D399"
                              : status === "H"
                                ? "#A7F3D0"
                                : isSeninIzin
                                  ? "#FECDD3"
                                  : "#FDE68A"
                          }`,
                    backgroundColor:
                      status === ""
                        ? "#F8FAFC"
                        : isMealCash
                          ? "#D1FAE5"
                          : status === "H"
                            ? "#ECFDF5"
                            : isSeninIzin
                              ? "#FFF1F2"
                              : "#FFFBEB",
                    color:
                      status === ""
                        ? "#94A3B8"
                        : status === "H"
                          ? "#047857"
                          : isSeninIzin
                            ? "#BE123C"
                            : "#B45309",
                  }}
                >
                  <div style={{ fontSize: "10px", fontWeight: 600 }}>
                    {short}
                  </div>
                  <div
                    style={{
                      fontSize: "14px",
                      fontWeight: 800,
                      lineHeight: 1.2,
                      marginTop: "2px",
                    }}
                  >
                    {isMealCash ? "H+" : status || "–"}
                  </div>
                  <div
                    style={{
                      height: "11px",
                      fontSize: "8px",
                      fontWeight: 700,
                      color: "#047857",
                      lineHeight: "11px",
                    }}
                  >
                    {isMealCash ? "+Rp" : ""}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rincian Nominal */}
        <div
          style={{
            border: "1px solid #E2E8F0",
            borderRadius: "12px",
            padding: "14px 16px",
            fontSize: "13px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              paddingBottom: "8px",
              borderBottom: "1px dashed #E2E8F0",
            }}
          >
            <span style={{ color: "#475569" }}>Gaji Pokok Mingguan</span>
            <span style={{ fontWeight: 600 }}>
              {formatRupiah(record.weeklySalary)}
            </span>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "8px 0",
              borderBottom: "1px dashed #E2E8F0",
            }}
          >
            <span style={{ color: "#475569" }}>
              {!hasAttendanceHadir
                ? "Belum ada kehadiran (0/6)"
                : totalBelumDicatat > 0
                  ? `Belum Hadir / Izin (${totalTidakHadir} × ${formatRupiah(record.dailyDeduction)})`
                  : `Potongan Izin Pokok (${record.totalIzin} × ${formatRupiah(record.dailyDeduction)})`}
            </span>
            <span
              style={{
                fontWeight: 600,
                color: potonganPokok > 0 ? "#D97706" : "#64748B",
              }}
            >
              {potonganPokok > 0 ? `-${formatRupiah(potonganPokok)}` : "Rp 0"}
            </span>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "8px 0",
              borderBottom: "1px solid #E2E8F0",
            }}
          >
            <span style={{ fontWeight: 700, color: "#0F172A" }}>
              Gaji Pokok Bersih
            </span>
            <span style={{ fontWeight: 700 }}>
              {formatRupiah(record.gajiPokokBersih)}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "8px 0",
              borderBottom: "1px dashed #E2E8F0",
            }}
          >
            <span style={{ color: "#475569" }}>
              Uang Bensin{" "}
              {!hasAttendanceHadir
                ? "(Belum hadir)"
                : totalBelumDicatat > 0
                  ? `(${record.totalHadir}/6 hari)`
                  : potonganBensin > 0
                    ? `(Potong ${formatRupiah(potonganBensin)})`
                    : "(Full)"}
            </span>
            <span style={{ fontWeight: 600 }}>
              {formatRupiah(record.bensin)}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "8px 0",
              borderBottom: "1px dashed #E2E8F0",
            }}
          >
            <span style={{ color: "#475569" }}>
              {(record.totalUangMakanHari ?? 0) > 0
                ? `Uang Makan (${record.totalUangMakanHari} × ${formatRupiah(rules.uangMakanHarian)})`
                : "Uang Makan (Ikut makan di tempat)"}
            </span>
            <span
              style={{
                fontWeight: 600,
                color: (record.uangMakan ?? 0) > 0 ? "#059669" : "#94A3B8",
              }}
            >
              {(record.uangMakan ?? 0) > 0
                ? `+${formatRupiah(record.uangMakan ?? 0)}`
                : "Rp 0"}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "8px 0",
              borderBottom: "1px solid #E2E8F0",
            }}
          >
            <span style={{ color: "#475569" }}>
              Bonus Mingguan ({getBonusLabel(record.bonusStatus)})
            </span>
            <span
              style={{
                fontWeight: 700,
                color:
                  record.bonusStatus === "pending"
                    ? "#94A3B8"
                    : record.bonusStatus === "forfeited"
                      ? "#E11D48"
                      : record.bonusStatus === "reduced"
                        ? "#D97706"
                        : record.bonusStatus === "progress"
                          ? "#334155"
                          : "#059669",
              }}
            >
              {formatRupiah(record.bonus)}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              paddingTop: "8px",
              fontSize: "12px",
              color: "#64748B",
            }}
          >
            <span>Total Seluruh Potongan</span>
            <span>
              {totalPotongan > 0 ? `-${formatRupiah(totalPotongan)}` : "Rp 0"}
            </span>
          </div>
        </div>

        {/* Grand Total */}
        <div
          style={{
            marginTop: "14px",
            backgroundColor: "#ECFDF5",
            border: "1px solid #A7F3D0",
            borderRadius: "12px",
            padding: "14px 18px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span
            style={{
              fontSize: "13px",
              fontWeight: 800,
              color: "#065F46",
            }}
          >
            TOTAL GAJI DITERIMA
          </span>
          <span
            style={{
              fontSize: "20px",
              fontWeight: 800,
              color: "#047857",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {formatRupiah(record.totalTerima)}
          </span>
        </div>
      </div>
    </div>
  );
});

