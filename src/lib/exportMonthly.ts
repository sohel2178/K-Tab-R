"use client";

import { fmtDhaka, splitSeconds } from "./time";
import { monthlyFuel } from "./vehicle";
import type { Device, MonthlyData } from "@/types/models";

const COLUMNS = [
  "Date",
  "Start Time",
  "End Time",
  "Running Time",
  "Jamming Time",
  "Idle Time",
  "Distance (KM)",
  "Fuel (Litre)",
];

function hm(sec: number) {
  const { h, m } = splitSeconds(sec);
  return `${h} h ${m} min`;
}

function buildRows(rows: MonthlyData[], device: Device) {
  return rows.map((d) => {
    const fuel = monthlyFuel(d, device);
    return [
      `${String(d._id.day).padStart(2, "0")}-${String(d._id.month + 1).padStart(2, "0")}-${d._id.year}`,
      fmtDhaka(d.start_time, "hh:mm a"),
      fmtDhaka(d.end_time, "hh:mm a"),
      hm(d.running_time),
      hm(d.congestion_time),
      hm(d.idle_time),
      (d.distance / 1000).toFixed(2),
      fuel === null ? "" : fuel.toFixed(2),
    ];
  });
}

function summary(rows: MonthlyData[], device: Device) {
  const km = rows.reduce((s, d) => s + d.distance, 0) / 1000;
  const fuels = rows.map((d) => monthlyFuel(d, device));
  const litres = fuels.every((f) => f === null) ? null : fuels.reduce<number>((s, f) => s + (f ?? 0), 0);
  return [
    ["Device ID", device.code ?? device.id],
    ["Registration Number", device.registration_number ?? ""],
    ["Report Created", fmtDhaka(new Date().toISOString(), "dd-MM-yyyy hh:mm a")],
    ["Total Distance (KM)", km.toFixed(2)],
    ["Total Fuel (Litre)", litres === null ? "" : litres.toFixed(2)],
  ];
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function exportMonthlyExcel(rows: MonthlyData[], device: Device, label: string) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Monthly Data");
  summary(rows, device).forEach((r) => ws.addRow(r));
  ws.addRow([]);
  const header = ws.addRow(COLUMNS);
  header.font = { bold: true };
  buildRows(rows, device).forEach((r) => ws.addRow(r));
  ws.columns.forEach((c) => (c.width = 18));
  const buf = await wb.xlsx.writeBuffer();
  download(
    new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    `monthly_report_${label}.xlsx`,
  );
}

export async function exportMonthlyPdf(rows: MonthlyData[], device: Device, label: string) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  doc.setFontSize(16);
  doc.text("Monthly Report", 40, 44);
  autoTable(doc, {
    startY: 60,
    body: summary(rows, device),
    theme: "plain",
    styles: { fontSize: 10, cellPadding: 2 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 140 } },
  });
  autoTable(doc, {
    head: [COLUMNS],
    body: buildRows(rows, device),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [27, 37, 45] },
    alternateRowStyles: { fillColor: [244, 246, 245] },
  });
  doc.save(`monthly_report_${label}.pdf`);
}
