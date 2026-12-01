import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { CustomerMonthlyBill, MonthlyReportSummary } from "@/lib/calculations";
import { formatDateShort, formatMonthLabel, formatRs, sanitizeWhatsAppPhone } from "@/lib/format";
import { Language, OwnerProfile } from "@/types/kitchen";

export function buildUpiUri(owner: OwnerProfile, amount?: number, note?: string): string {
  if (!owner.upiId?.trim()) return "";
  const params = new URLSearchParams({
    pa: owner.upiId.trim(),
    pn: owner.businessName?.trim() || "Kitchen Hisaab",
    cu: "INR",
  });
  if (amount && amount > 0) {
    params.set("am", amount.toFixed(2));
  }
  if (note) {
    params.set("tn", note);
  }
  return `upi://pay?${params.toString()}`;
}

export async function generateUpiQrDataUrl(
  owner: OwnerProfile,
  amount?: number,
  note?: string
): Promise<string> {
  const uri = buildUpiUri(owner, amount, note);
  if (!uri) return "";
  return QRCode.toDataURL(uri, {
    width: 220,
    margin: 1,
    color: { dark: "#0f172a", light: "#ffffff" },
  });
}

/**
 * Renders the local chef-hat + spoon logo to a crisp PNG data URL offline
 * via HTML5 Canvas so jsPDF can embed it directly in bill headers.
 */
function renderChefLogoPng(): string {
  if (typeof document === "undefined") return "";
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    // Rounded background
    ctx.fillStyle = "#d9480f";
    ctx.beginPath();
    ctx.roundRect(0, 0, 128, 128, 28);
    ctx.fill();

    // Chef hat puffs
    ctx.fillStyle = "#fff8f0";
    ctx.beginPath();
    ctx.arc(38, 48, 16, 0, Math.PI * 2);
    ctx.arc(64, 38, 20, 0, Math.PI * 2);
    ctx.arc(90, 48, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(36, 46, 56, 16);

    // Hat band
    ctx.fillStyle = "#fdebd8";
    ctx.beginPath();
    ctx.roundRect(38, 64, 52, 13, 5);
    ctx.fill();

    // Spoon
    ctx.fillStyle = "#fff8f0";
    ctx.beginPath();
    ctx.ellipse(44, 96, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(54, 93, 44, 6, 3);
    ctx.fill();

    return canvas.toDataURL("image/png");
  } catch {
    return "";
  }
}

export async function generateCustomerBillPDF(
  bill: CustomerMonthlyBill,
  owner: OwnerProfile
): Promise<void> {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const business = owner.businessName || "Kitchen Hisaab";
  const monthLabel = formatMonthLabel(bill.month, "en");

  const logoPng = renderChefLogoPng();
  const titleX = logoPng ? 30 : 14;
  if (logoPng) {
    doc.addImage(logoPng, "PNG", 14, 11, 13, 13);
  }

  doc.setFontSize(18);
  doc.setTextColor(43, 22, 10);
  doc.text(business, titleX, 18);
  doc.setFontSize(9.5);
  doc.setTextColor(100);
  const ownerSub = [
    owner.name ? `Owner: ${owner.name}` : "",
    owner.mobile ? `Mob: ${owner.mobile}` : "",
    owner.upiId ? `UPI: ${owner.upiId}` : "",
  ]
    .filter(Boolean)
    .join("  |  ");
  if (ownerSub) doc.text(ownerSub, titleX, 24);

  doc.setDrawColor(217, 72, 15);
  doc.line(14, 28, 196, 28);

  doc.setTextColor(20);
  doc.setFontSize(12);
  doc.text(`Monthly Bill - ${monthLabel}`, 14, 36);
  doc.setFontSize(10);
  doc.text(`Customer: ${bill.customer.name} (${bill.customer.mobile || "N/A"})`, 14, 42);

  const rows: Array<Array<string | number>> = [];
  for (const entry of bill.entries) {
    for (const item of entry.items) {
      rows.push([
        formatDateShort(entry.date),
        entry.meal.toUpperCase(),
        `${item.itemName}`,
        item.plateType === "full" ? "Full" : "Half",
        item.qty,
        formatRs(item.rate),
        formatRs(item.amount),
      ]);
    }
  }

  if (rows.length > 0) {
    autoTable(doc, {
      startY: 48,
      head: [["Date", "Meal", "Item", "Plate", "Qty", "Rate", "Amount"]],
      body: rows,
      styles: { fontSize: 8.5, cellPadding: 2 },
      headStyles: { fillColor: [217, 72, 15] },
    });
  } else {
    doc.text("No meal entries in this month.", 14, 52);
  }

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 58;

  let y = finalY + 10;
  if (y > 235) {
    doc.addPage();
    y = 20;
  }

  doc.setFontSize(10.5);
  doc.text(`Previous Balance: ${formatRs(bill.previousBalance)}`, 14, y);
  doc.text(`Month Food Total: ${formatRs(bill.monthTotal)}`, 14, y + 6);
  doc.text(`Payments Received: - ${formatRs(bill.paymentsTotal)}`, 14, y + 12);
  doc.setFontSize(13);
  doc.text(`Final Due: ${formatRs(bill.finalDue)}`, 14, y + 21);

  if (owner.upiId) {
    try {
      const qrData = await generateUpiQrDataUrl(
        owner,
        bill.finalDue > 0 ? bill.finalDue : undefined,
        `Bill ${monthLabel} - ${bill.customer.name}`
      );
      if (qrData) {
        doc.addImage(qrData, "PNG", 150, y - 4, 40, 40);
        doc.setFontSize(8);
        doc.text("Scan UPI QR to Pay", 154, y + 40);
      }
    } catch {
      // Ignore QR error if any
    }
  }

  doc.save(`Bill_${bill.customer.name.replace(/\s+/g, "_")}_${bill.month}.pdf`);
}

export function buildWhatsAppCustomerBillUrl(
  bill: CustomerMonthlyBill,
  owner: OwnerProfile,
  lang: Language
): string {
  const phone = sanitizeWhatsAppPhone(bill.customer.mobile);
  const monthLabel = formatMonthLabel(bill.month, lang);
  const biz = owner.businessName || "Kitchen Hisaab";
  const lines =
    lang === "hi"
      ? [
          `*${biz}*`,
          `नमस्ते ${bill.customer.name} जी,`,
          `${monthLabel} का आपका भोजन बिल:`,
          `• पिछला बकाया: ${formatRs(bill.previousBalance)}`,
          `• इस महीने का बिल: ${formatRs(bill.monthTotal)}`,
          `• प्राप्त भुगतान: ${formatRs(bill.paymentsTotal)}`,
          `• *कुल बकाया: ${formatRs(bill.finalDue)}*`,
          owner.upiId ? `UPI ID: ${owner.upiId}` : "",
          `धन्यवाद!`,
        ]
      : [
          `*${biz}*`,
          `Hello ${bill.customer.name},`,
          `Your meal bill for ${monthLabel}:`,
          `• Previous Balance: ${formatRs(bill.previousBalance)}`,
          `• Month Total: ${formatRs(bill.monthTotal)}`,
          `• Paid: ${formatRs(bill.paymentsTotal)}`,
          `• *Final Due: ${formatRs(bill.finalDue)}*`,
          owner.upiId ? `UPI ID: ${owner.upiId}` : "",
          `Thank you!`,
        ];

  const text = encodeURIComponent(lines.filter(Boolean).join("\n"));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}

export function buildWhatsAppReminderUrl(
  customerName: string,
  mobile: string,
  dueAmount: number,
  owner: OwnerProfile
): string {
  const phone = sanitizeWhatsAppPhone(mobile);
  const biz = owner.businessName || "Kitchen Hisaab";
  const lines = [
    `नमस्ते ${customerName} जी,`,
    `${biz} की ओर से विनम्र निवेदन है कि आपका *${formatRs(dueAmount)}* बकाया है।`,
    `कृपया सुविधा अनुसार भुगतान करने की कृपा करें।`,
    owner.upiId ? `UPI ID: ${owner.upiId}` : "",
    `धन्यवाद!`,
  ];
  const text = encodeURIComponent(lines.filter(Boolean).join("\n"));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}

export function exportMonthlyReportCSV(report: MonthlyReportSummary): void {
  const rows: string[][] = [
    ["Kitchen Hisaab Monthly Report", report.month],
    ["Today's Sale", String(report.todaySale)],
    ["Month Sale", String(report.monthSale)],
    ["Breakfast Sale", String(report.mealBreakdown.breakfast)],
    ["Lunch Sale", String(report.mealBreakdown.lunch)],
    ["Dinner Sale", String(report.mealBreakdown.dinner)],
    ["Total Expenses", String(report.expensesTotal)],
    ["Month Profit", String(report.monthProfit)],
    [],
    ["Top Selling Items", "Full Qty", "Half Qty", "Total Qty", "Revenue (Rs)"],
    ...report.topItems.map((i) => [
      i.itemName,
      String(i.fullQty),
      String(i.halfQty),
      String(i.totalQty),
      String(i.revenue),
    ]),
  ];

  const csvContent =
    "\uFEFF" +
    rows
      .map((r) =>
        r.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `KitchenHisaab_Report_${report.month}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function generateMonthlyReportPDF(
  report: MonthlyReportSummary,
  owner: OwnerProfile
): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const business = owner.businessName || "Kitchen Hisaab";
  const monthLabel = formatMonthLabel(report.month, "en");

  const logoPng = renderChefLogoPng();
  const titleX = logoPng ? 30 : 14;
  if (logoPng) {
    doc.addImage(logoPng, "PNG", 14, 11, 13, 13);
  }

  doc.setFontSize(17);
  doc.text(`${business} - Monthly Report`, titleX, 18);
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(`Month: ${monthLabel}  |  Generated: ${formatDateShort(report.todayDate)}`, titleX, 24);
  doc.setDrawColor(217, 72, 15);
  doc.line(14, 28, 196, 28);

  autoTable(doc, {
    startY: 34,
    head: [["Metric", "Amount"]],
    body: [
      ["Today's Sale", formatRs(report.todaySale)],
      ["This Month's Sale", formatRs(report.monthSale)],
      ["Breakfast Sale", formatRs(report.mealBreakdown.breakfast)],
      ["Lunch Sale", formatRs(report.mealBreakdown.lunch)],
      ["Dinner Sale", formatRs(report.mealBreakdown.dinner)],
      ["Total Kitchen Expenses", formatRs(report.expensesTotal)],
      ["Month Profit (Sale - Expenses)", formatRs(report.monthProfit)],
    ],
    styles: { fontSize: 9.5 },
    headStyles: { fillColor: [217, 72, 15] },
  });

  if (report.topItems.length > 0) {
    const y1 =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 90;
    autoTable(doc, {
      startY: y1 + 8,
      head: [["Top Selling Item", "Full", "Half", "Revenue"]],
      body: report.topItems.slice(0, 15).map((i) => [
        i.itemName,
        i.fullQty,
        i.halfQty,
        formatRs(i.revenue),
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [21, 128, 61] },
    });
  }

  doc.save(`KitchenHisaab_Report_${report.month}.pdf`);
}
