"use client";

import React, { useMemo, useState } from "react";
import { FileDown, FileSpreadsheet, Plus, Trash2, TrendingUp } from "lucide-react";
import { useKitchen } from "@/context/KitchenContext";
import { getMonthlyReport } from "@/lib/calculations";
import { exportMonthlyReportCSV, generateMonthlyReportPDF } from "@/lib/export";
import { currentMonthISO, formatDateShort, formatRs, todayISO } from "@/lib/format";
import { ExpenseCategory } from "@/types/kitchen";

const EXPENSE_CATEGORIES: ExpenseCategory[] = ["sabzi", "gas", "staff", "rent", "other"];

export function ReportsView() {
  const { state, tr, addExpense, deleteExpense, toast } = useKitchen();
  const [month, setMonth] = useState<string>(() => currentMonthISO());

  // Expense form
  const [expDate, setExpDate] = useState<string>(() => todayISO());
  const [expCategory, setExpCategory] = useState<ExpenseCategory>("sabzi");
  const [expAmount, setExpAmount] = useState("");
  const [expNote, setExpNote] = useState("");

  const today = todayISO();

  const report = useMemo(
    () => getMonthlyReport(month, today, state.entries, state.expenses),
    [month, today, state.entries, state.expenses]
  );

  const monthExpenses = useMemo(
    () =>
      state.expenses
        .filter((e) => e.date.startsWith(month))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.expenses, month]
  );

  const lunchDinnerMax = Math.max(
    report.mealBreakdown.lunch,
    report.mealBreakdown.dinner,
    report.mealBreakdown.breakfast,
    1
  );

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(expAmount);
    if (!Number.isFinite(num) || num <= 0) {
      toast("Enter valid expense amount", "error");
      return;
    }
    addExpense({
      date: expDate,
      category: expCategory,
      amount: num,
      note: expNote.trim() || undefined,
    });
    setExpAmount("");
    setExpNote("");
    toast(tr("save") + "!", "success");
  };

  return (
    <div className="space-y-4">
      {/* Header + Month Picker + Exports */}
      <div className="kh-card p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-base font-bold flex items-center gap-2">
            <TrendingUp className="w-5 h-5" style={{ color: "var(--kh-accent)" }} />
            {tr("reportsTitle")}
          </h1>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="kh-input text-xs font-bold min-h-[38px]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => exportMonthlyReportCSV(report)}
            className="kh-btn-secondary text-xs"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {tr("exportCsv")}
          </button>
          <button
            type="button"
            onClick={() => generateMonthlyReportPDF(report, state.owner)}
            className="kh-btn-primary text-xs"
          >
            <FileDown className="w-4 h-4" />
            {tr("exportPdf")}
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="kh-card p-3.5 space-y-1">
          <div className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
            {tr("todaySale")}
          </div>
          <div className="text-lg font-extrabold" style={{ color: "var(--kh-accent)" }}>
            {formatRs(report.todaySale)}
          </div>
        </div>

        <div className="kh-card p-3.5 space-y-1">
          <div className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
            {tr("monthSale")}
          </div>
          <div className="text-lg font-extrabold">{formatRs(report.monthSale)}</div>
        </div>

        <div className="kh-card p-3.5 space-y-1">
          <div className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
            {tr("totalExpenses")}
          </div>
          <div className="text-lg font-extrabold" style={{ color: "var(--kh-danger)" }}>
            {formatRs(report.expensesTotal)}
          </div>
        </div>

        <div className="kh-card p-3.5 space-y-1">
          <div className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
            {tr("monthProfit")}
          </div>
          <div
            className="text-lg font-extrabold"
            style={{
              color: report.monthProfit >= 0 ? "var(--kh-accent)" : "var(--kh-danger)",
            }}
          >
            {formatRs(report.monthProfit)}
          </div>
        </div>
      </div>

      {/* Lunch vs Dinner (+ Breakfast) */}
      <div className="kh-card p-4 space-y-3">
        <h2 className="font-bold text-sm">{tr("lunchVsDinner")}</h2>
        {(["breakfast", "lunch", "dinner"] as const).map((m) => {
          const val = report.mealBreakdown[m];
          const pct = Math.round((val / lunchDinnerMax) * 100);
          return (
            <div key={m} className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span>{tr(m)}</span>
                <span>{formatRs(val)}</span>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden kh-elevated">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${pct}%`,
                    background:
                      m === "lunch"
                        ? "var(--kh-chart-1)"
                        : m === "dinner"
                          ? "var(--kh-chart-2)"
                          : "var(--kh-chart-3)",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Top Selling Items */}
      <div className="kh-card p-4 space-y-2.5">
        <h2 className="font-bold text-sm">{tr("topSellingItems")}</h2>
        {report.topItems.length === 0 ? (
          <p className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
            {tr("noBillActivity")}
          </p>
        ) : (
          <div className="space-y-2">
            {report.topItems.slice(0, 8).map((item) => (
              <div
                key={item.itemId}
                className="kh-elevated rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-bold text-sm">{item.itemName}</div>
                  <div style={{ color: "var(--kh-text-secondary)" }}>
                    {tr("full")}: {item.fullQty} • {tr("half")}: {item.halfQty}
                  </div>
                </div>
                <div className="font-extrabold text-sm" style={{ color: "var(--kh-accent)" }}>
                  {formatRs(item.revenue)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Kitchen Expenses */}
      <div className="kh-card p-4 space-y-3">
        <h2 className="font-bold text-sm">{tr("kitchenExpenses")}</h2>

        <form onSubmit={handleAddExpense} className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              className="kh-input text-xs"
              required
            />
            <select
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
              className="kh-input text-xs font-bold"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {tr(cat)}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="1"
              step="0.5"
              inputMode="decimal"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder={`${tr("amount")} (Rs)`}
              className="kh-input text-xs font-bold"
              required
            />
            <input
              type="text"
              value={expNote}
              onChange={(e) => setExpNote(e.target.value)}
              placeholder={tr("note")}
              className="kh-input text-xs"
            />
          </div>
          <button type="submit" className="kh-btn-secondary w-full text-xs">
            <Plus className="w-4 h-4" />
            {tr("addExpense")}
          </button>
        </form>

        {monthExpenses.length > 0 && (
          <div className="space-y-2 pt-2 border-t" style={{ borderColor: "var(--kh-border)" }}>
            {monthExpenses.map((exp) => (
              <div
                key={exp.id}
                className="kh-elevated rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-bold">
                    {tr(exp.category)} •{" "}
                    <span style={{ color: "var(--kh-danger)" }}>{formatRs(exp.amount)}</span>
                  </div>
                  <div style={{ color: "var(--kh-text-secondary)" }}>
                    {formatDateShort(exp.date)}
                    {exp.note ? ` • ${exp.note}` : ""}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteExpense(exp.id)}
                  aria-label={tr("delete")}
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ color: "var(--kh-danger)" }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
