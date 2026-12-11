"use client";

import { forwardRef } from "react";
import { formatRupiah, WORK_DAYS } from "@/lib/payroll";
import type { PayrollRecordSnapshot, RulesSnapshot } from "@/types/payroll";

interface BossReportTemplateProps {
  periodLabel: string;
  records: PayrollRecordSnapshot[];
  grandTotal: number;
  rules: RulesSnapshot;
  printedAtLabel?: string;
}

export const BossReportTemplate = forwardRef<
  HTMLDivElement,
  BossReportTemplateProps
>(function BossReportTemplate(
  { periodLabel, records, grandTotal, rules, printedAtLabel },
  ref,
) {
  const fullAttendanceCount = records.filter(
    (r) => r.totalHadir === WORK_DAYS.length,
  ).length;
  const totalIzinDays = records.reduce((sum, r) => sum + r.totalIzin, 0);

  return (
    <div
      style={{
        position: "fixed",
        left: "-9999px",
        top: 0,
        width: "780px",
        pointerEvents: "none",
        zIndex: -1,
      }}
      aria-hidden="true"
    >
      <div
        ref={ref}
        style={{
          width: "780px",
          backgroundColor: "#FFFFFF",
          color: "#0F172A",
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          padding: "28px",
          boxSizing: "border-box",
        }}
      >
        {/* Header Banner */}
        <div
          style={{
            backgroundColor: "#0F172A",
            color: "#FFFFFF",
            borderRadius: "16px",
            padding: "20px 24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "20px",
          }}
        >
          <div>
            <div
              style={{
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "#34D399",
                marginBottom: "4px",
              }}
            >
              CEO Najwa • Laporan Transfer Mingguan
            </div>
            <div
              style={{
                fontSize: "22px",
                fontWeight: 800,
                letterSpacing: "-0.02em",
                lineHeight: 1.2,
              }}
            >
              Periode {periodLabel}
            </div>
            <div
              style={{
                fontSize: "12px",
                color: "#CBD5E1",
                marginTop: "6px",
              }}
            >
              {records.length} Karyawan • {fullAttendanceCount} Berangkat Full •{" "}
              {totalIzinDays} Total Hari Izin
              {printedAtLabel ? ` • Dicetak ${printedAtLabel}` : ""}
            </div>
          </div>

          <div
            style={{
              textAlign: "right",
              backgroundColor: "#1E293B",
              border: "1px solid #334155",
              borderRadius: "12px",
              padding: "12px 16px",
              minWidth: "205px",
            }}
          >
            <div
              style={{
                fontSize: "11px",
                color: "#94A3B8",
                fontWeight: 600,
                marginBottom: "4px",
              }}
            >
              TOTAL TRANSFER
            </div>
            <div
              style={{
                fontSize: "22px",
                fontWeight: 800,
                color: "#34D399",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {formatRupiah(grandTotal)}
            </div>
          </div>
        </div>

        {/* Table */}
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "12px",
            border: "1px solid #E2E8F0",
            borderRadius: "12px",
            overflow: "hidden",
          }}
        >
          <thead>
            <tr
              style={{
                backgroundColor: "#F1F5F9",
                color: "#334155",
                textAlign: "left",
              }}
            >
              <th
                style={{
                  padding: "10px 6px",
                  borderBottom: "1px solid #CBD5E1",
                  fontWeight: 700,
                  width: "28px",
                  textAlign: "center",
                }}
              >
                No
              </th>
              <th
                style={{
                  padding: "10px 8px",
                  borderBottom: "1px solid #CBD5E1",
                  fontWeight: 700,
                  width: "154px",
                }}
              >
                Nama &amp; Rekening
              </th>
              <th
                style={{
                  padding: "10px 6px",
                  borderBottom: "1px solid #CBD5E1",
                  fontWeight: 700,
                  width: "156px",
                  textAlign: "center",
                }}
              >
                Kehadiran (Sen–Sab)
              </th>
              <th
                style={{
                  padding: "10px 6px",
                  borderBottom: "1px solid #CBD5E1",
                  fontWeight: 700,
                  textAlign: "right",
                  width: "82px",
                }}
              >
                Pokok
              </th>
              <th
                style={{
                  padding: "10px 6px",
                  borderBottom: "1px solid #CBD5E1",
                  fontWeight: 700,
                  textAlign: "right",
                  width: "68px",
                }}
              >
                Bensin
              </th>
              <th
                style={{
                  padding: "10px 6px",
                  borderBottom: "1px solid #CBD5E1",
                  fontWeight: 700,
                  textAlign: "right",
                  width: "72px",
                }}
              >
                Makan
              </th>
              <th
                style={{
                  padding: "10px 6px",
                  borderBottom: "1px solid #CBD5E1",
                  fontWeight: 700,
                  textAlign: "right",
                  width: "74px",
                }}
              >
                Bonus
              </th>
              <th
                style={{
                  padding: "10px 8px",
                  borderBottom: "1px solid #CBD5E1",
                  fontWeight: 700,
                  textAlign: "right",
                  width: "90px",
                }}
              >
                Total Transfer
              </th>
            </tr>
          </thead>

          <tbody>
            {records.map((rec, index) => {
              const rowBg = index % 2 === 1 ? "#F8FAFC" : "#FFFFFF";
              const bankInfo = [rec.bankName, rec.accountNumber]
                .filter(Boolean)
                .join(" • ");

              return (
                <tr key={rec.employeeId} style={{ backgroundColor: rowBg }}>
                  <td
                    style={{
                      padding: "10px 8px",
                      borderBottom: "1px solid #E2E8F0",
                      textAlign: "center",
                      color: "#64748B",
                      fontWeight: 600,
                      verticalAlign: "middle",
                    }}
                  >
                    {index + 1}
                  </td>
                  <td
                    style={{
                      padding: "10px 10px",
                      borderBottom: "1px solid #E2E8F0",
                      verticalAlign: "middle",
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 700,
                        color: "#0F172A",
                        fontSize: "13px",
                      }}
                    >
                      {rec.name}
                    </div>
                    {bankInfo ? (
                      <div
                        style={{
                          fontSize: "11px",
                          color: "#475569",
                          marginTop: "2px",
                        }}
                      >
                        {bankInfo}
                      </div>
                    ) : (
                      <div
                        style={{
                          fontSize: "11px",
                          color: "#94A3B8",
                          marginTop: "2px",
                        }}
                      >
                        Tunai / Tanpa rekening
                      </div>
                    )}
                  </td>
                  <td
                    style={{
                      padding: "10px 6px",
                      borderBottom: "1px solid #E2E8F0",
                      verticalAlign: "middle",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "center",
                        gap: "3px",
                      }}
                    >
                      {WORK_DAYS.map(({ key, short }) => {
                        const status = rec.attendance[key];
                        const isMealCash =
                          status === "H" && Boolean(rec.mealCash?.[key]);
                        const isSeninIzin = key === "mon" && status === "I";
                        const bg =
                          status === ""
                            ? "#F8FAFC"
                            : isMealCash
                              ? "#D1FAE5"
                              : status === "H"
                                ? "#ECFDF5"
                                : isSeninIzin
                                  ? "#FFF1F2"
                                  : "#FFFBEB";
                        const borderStyle =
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
                              }`;
                        const color =
                          status === ""
                            ? "#94A3B8"
                            : status === "H"
                              ? "#047857"
                              : isSeninIzin
                                ? "#BE123C"
                                : "#B45309";
                        return (
                          <div
                            key={key}
                            style={{
                              width: "22px",
                              borderRadius: "5px",
                              border: borderStyle,
                              backgroundColor: bg,
                              color,
                              textAlign: "center",
                              padding: "2px 0",
                              lineHeight: 1.1,
                            }}
                          >
                            <div style={{ fontSize: "8px", opacity: 0.85 }}>
                              {short.slice(0, 2)}
                            </div>
                            <div style={{ fontSize: "10px", fontWeight: 800 }}>
                              {isMealCash ? "H+" : status || "–"}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div
                      style={{
                        textAlign: "center",
                        fontSize: "10px",
                        color: "#64748B",
                        marginTop: "3px",
                        fontWeight: 600,
                      }}
                    >
                      {rec.totalHadir + rec.totalIzin === 0
                        ? "Belum diabsen"
                        : `${rec.totalHadir}/6 Hadir${rec.totalIzin > 0 ? ` (${rec.totalIzin} Izin)` : ""}`}
                    </div>
                  </td>
                  <td
                    style={{
                      padding: "10px 8px",
                      borderBottom: "1px solid #E2E8F0",
                      textAlign: "right",
                      fontVariantNumeric: "tabular-nums",
                      verticalAlign: "middle",
                      fontWeight: 600,
                    }}
                  >
                    {formatRupiah(rec.gajiPokokBersih)}
                  </td>
                  <td
                    style={{
                      padding: "10px 6px",
                      borderBottom: "1px solid #E2E8F0",
                      textAlign: "right",
                      fontVariantNumeric: "tabular-nums",
                      verticalAlign: "middle",
                      color:
                        rec.totalHadir === 0
                          ? "#94A3B8"
                          : rec.totalIzin > 0 &&
                              rec.bensin < (rec.bensinFull ?? rec.bensin)
                            ? "#B45309"
                            : "#0F172A",
                      fontWeight: 600,
                    }}
                  >
                    {formatRupiah(rec.bensin)}
                  </td>
                  <td
                    style={{
                      padding: "10px 6px",
                      borderBottom: "1px solid #E2E8F0",
                      textAlign: "right",
                      fontVariantNumeric: "tabular-nums",
                      verticalAlign: "middle",
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 700,
                        color:
                          (rec.uangMakan ?? 0) > 0 ? "#059669" : "#94A3B8",
                      }}
                    >
                      {(rec.uangMakan ?? 0) > 0
                        ? formatRupiah(rec.uangMakan ?? 0)
                        : "–"}
                    </div>
                    {(rec.totalUangMakanHari ?? 0) > 0 ? (
                      <div
                        style={{
                          fontSize: "9px",
                          fontWeight: 600,
                          color: "#047857",
                          marginTop: "1px",
                        }}
                      >
                        {rec.totalUangMakanHari} hari
                      </div>
                    ) : null}
                  </td>
                  <td
                    style={{
                      padding: "10px 8px",
                      borderBottom: "1px solid #E2E8F0",
                      textAlign: "right",
                      fontVariantNumeric: "tabular-nums",
                      verticalAlign: "middle",
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 700,
                        color:
                          rec.bonusStatus === "pending"
                            ? "#94A3B8"
                            : rec.bonusStatus === "forfeited"
                              ? "#E11D48"
                              : rec.bonusStatus === "reduced"
                                ? "#D97706"
                                : rec.bonusStatus === "progress"
                                  ? "#334155"
                                  : "#059669",
                      }}
                    >
                      {formatRupiah(rec.bonus)}
                    </div>
                    {rec.bonusStatus === "pending" ? (
                      <div
                        style={{
                          fontSize: "9px",
                          fontWeight: 600,
                          color: "#94A3B8",
                          marginTop: "1px",
                        }}
                      >
                        Belum hadir
                      </div>
                    ) : rec.bonusStatus === "progress" ? (
                      <div
                        style={{
                          fontSize: "9px",
                          fontWeight: 600,
                          color: "#64748B",
                          marginTop: "1px",
                        }}
                      >
                        Berjalan
                      </div>
                    ) : rec.bonusStatus === "forfeited" ? (
                      <div
                        style={{
                          fontSize: "9px",
                          fontWeight: 700,
                          color: "#E11D48",
                          marginTop: "1px",
                        }}
                      >
                        Hangus (Senin)
                      </div>
                    ) : rec.bonusStatus === "reduced" ? (
                      <div
                        style={{
                          fontSize: "9px",
                          fontWeight: 600,
                          color: "#D97706",
                          marginTop: "1px",
                        }}
                      >
                        Terpotong
                      </div>
                    ) : null}
                  </td>
                  <td
                    style={{
                      padding: "10px 10px",
                      borderBottom: "1px solid #E2E8F0",
                      textAlign: "right",
                      fontVariantNumeric: "tabular-nums",
                      verticalAlign: "middle",
                      fontWeight: 800,
                      fontSize: "13px",
                      color: "#0F172A",
                    }}
                  >
                    {formatRupiah(rec.totalTerima)}
                  </td>
                </tr>
              );
            })}
          </tbody>

          <tfoot>
            <tr style={{ backgroundColor: "#0F172A", color: "#FFFFFF" }}>
              <td
                colSpan={7}
                style={{
                  padding: "12px 12px",
                  fontWeight: 800,
                  fontSize: "13px",
                  letterSpacing: "0.03em",
                }}
              >
                TOTAL TRANSFER KESELURUHAN ({records.length} KARYAWAN)
              </td>
              <td
                style={{
                  padding: "12px 10px",
                  textAlign: "right",
                  fontWeight: 800,
                  fontSize: "15px",
                  color: "#34D399",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {formatRupiah(grandTotal)}
              </td>
            </tr>
          </tfoot>
        </table>

        {/* Footer Rules Note */}
        <div
          style={{
            marginTop: "14px",
            padding: "10px 14px",
            backgroundColor: "#F8FAFC",
            border: "1px solid #E2E8F0",
            borderRadius: "10px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "11px",
            color: "#475569",
          }}
        >
          <div>
            <strong>Aturan:</strong> Uang Makan{" "}
            {formatRupiah(rules.uangMakanHarian)}/hr • Gaji, bensin &amp; bonus
            sesuai tiap karyawan •{" "}
            <span style={{ color: "#E11D48", fontWeight: 700 }}>
              Izin Senin = Bonus Hangus
            </span>
          </div>
          <div style={{ color: "#64748B", fontWeight: 600 }}>
            H = Hadir • H+ = Uang Makan • I = Izin
          </div>
        </div>
      </div>
    </div>
  );
});

