"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { useKitchen } from "@/context/KitchenContext";
import { todayISO } from "@/lib/format";
import { PaymentMode } from "@/types/kitchen";

export function PaymentModal({
  open,
  defaultCustomerId,
  onClose,
}: {
  open: boolean;
  defaultCustomerId?: string;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <PaymentModalForm
      key={defaultCustomerId || "default"}
      defaultCustomerId={defaultCustomerId}
      onClose={onClose}
    />
  );
}

function PaymentModalForm({
  defaultCustomerId,
  onClose,
}: {
  defaultCustomerId?: string;
  onClose: () => void;
}) {
  const { state, tr, addPayment, toast } = useKitchen();
  const [customerId, setCustomerId] = useState(
    defaultCustomerId || state.customers[0]?.id || ""
  );
  const [date, setDate] = useState(todayISO());
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<PaymentMode>("cash");
  const [note, setNote] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!customerId || !Number.isFinite(num) || num <= 0) {
      toast("Enter valid customer and amount", "error");
      return;
    }
    addPayment({
      customerId,
      date,
      amount: num,
      mode,
      note: note.trim() || undefined,
    });
    toast(tr("paymentSaved"), "success");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div
        className="w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4 border"
        style={{ background: "var(--kh-bg-card)", borderColor: "var(--kh-border)" }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">{tr("addPayment")}</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl kh-elevated flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-semibold">{tr("selectCustomer")}</label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="kh-input w-full"
              required
            >
              {state.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.mobile || "-"})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold">{tr("date")}</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="kh-input w-full"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">{tr("amount")} (Rs)</label>
              <input
                type="number"
                min="1"
                step="0.5"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="500"
                className="kh-input w-full font-bold"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">{tr("paymentMode")}</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode("cash")}
                className={mode === "cash" ? "kh-btn-primary" : "kh-btn-secondary"}
              >
                {tr("cash")}
              </button>
              <button
                type="button"
                onClick={() => setMode("upi")}
                className={mode === "upi" ? "kh-btn-primary" : "kh-btn-secondary"}
              >
                {tr("upi")}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">{tr("note")}</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Advance / Monthly bill"
              className="kh-input w-full"
            />
          </div>

          <button type="submit" className="kh-btn-primary w-full">
            {tr("save")}
          </button>
        </form>
      </div>
    </div>
  );
}
