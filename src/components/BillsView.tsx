"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  FileDown,
  IndianRupee,
  MessageCircle,
  Plus,
  QrCode,
  Trash2,
} from "lucide-react";
import { useKitchen } from "@/context/KitchenContext";
import { getCustomerMonthlyBill, getDueList } from "@/lib/calculations";
import {
  buildWhatsAppCustomerBillUrl,
  buildWhatsAppReminderUrl,
  generateCustomerBillPDF,
  generateUpiQrDataUrl,
} from "@/lib/export";
import {
  currentMonthISO,
  formatDateShort,
  formatMonthLabel,
  formatRs,
  todayISO,
} from "@/lib/format";
import { PaymentModal } from "@/components/PaymentModal";

export function BillsView() {
  const { state, lang, tr, deletePayment, requestAdminPin, toast } = useKitchen();

  const [subTab, setSubTab] = useState<"customer" | "payments">("customer");
  const [month, setMonth] = useState<string>(() => currentMonthISO());
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const [payOpen, setPayOpen] = useState(false);
  const [payCustId, setPayCustId] = useState<string | undefined>(undefined);

  const effectiveCustomerId = useMemo(() => {
    if (selectedCustomerId && state.customers.some((c) => c.id === selectedCustomerId)) {
      return selectedCustomerId;
    }
    return state.customers[0]?.id || "";
  }, [selectedCustomerId, state.customers]);

  const selectedCustomer = useMemo(
    () => state.customers.find((c) => c.id === effectiveCustomerId) || null,
    [state.customers, effectiveCustomerId]
  );

  const customerBill = useMemo(() => {
    if (!selectedCustomer) return null;
    return getCustomerMonthlyBill(selectedCustomer, month, state.entries, state.payments);
  }, [selectedCustomer, month, state.entries, state.payments]);

  const dueList = useMemo(
    () => getDueList(state.customers, state.entries, state.payments),
    [state.customers, state.entries, state.payments]
  );

  const customerMap = useMemo(
    () => new Map(state.customers.map((c) => [c.id, c])),
    [state.customers]
  );

  useEffect(() => {
    let active = true;
    const amount = subTab === "customer" ? customerBill?.finalDue : undefined;
    if (!state.owner.upiId?.trim()) return;
    generateUpiQrDataUrl(state.owner, amount && amount > 0 ? amount : undefined)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [state.owner, subTab, customerBill?.finalDue]);

  const activeQrDataUrl = state.owner.upiId?.trim() ? qrDataUrl : "";

  const handleDeletePayment = async (id: string, date: string) => {
    if (date !== todayISO()) {
      const ok = await requestAdminPin(tr("backdatedPinRequired"));
      if (!ok) return;
    }
    deletePayment(id);
    toast(tr("delete") + "!", "info");
  };

  return (
    <div className="space-y-4">
      {/* Sub-Tabs */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setSubTab("customer")}
          className={subTab === "customer" ? "kh-btn-primary text-xs" : "kh-btn-secondary text-xs"}
        >
          {tr("customerBill")}
        </button>
        <button
          type="button"
          onClick={() => setSubTab("payments")}
          className={subTab === "payments" ? "kh-btn-primary text-xs" : "kh-btn-secondary text-xs"}
        >
          {tr("paymentsTab")}
        </button>
      </div>

      {/* Month Picker (for Customer Bill) */}
      {subTab === "customer" && (
        <div className="kh-card p-3 flex items-center gap-2.5">
          <span className="text-xs font-bold shrink-0">{tr("month")}:</span>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="kh-input flex-1 text-sm font-bold"
          />
        </div>
      )}

      {/* CUSTOMER BILL */}
      {subTab === "customer" && (
        <div className="space-y-3.5">
          {state.customers.length === 0 ? (
            <div className="kh-card p-6 flex flex-col items-center text-center gap-2.5">
              <Image
                src="/illustrations/empty-tiffin.svg"
                alt="No customers"
                width={136}
                height={110}
                unoptimized
                className="w-32 h-auto"
              />
              <p className="text-sm" style={{ color: "var(--kh-text-secondary)" }}>
                {tr("noCustomersYet")}
              </p>
            </div>
          ) : (
            <>
              <select
                value={effectiveCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="kh-input w-full font-bold"
              >
                {state.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.mobile || "-"})
                  </option>
                ))}
              </select>

              {customerBill && (
                <div className="kh-card p-4 space-y-4">
                  {/* Owner Header */}
                  <div
                    className="flex items-start justify-between gap-3 pb-3 border-b"
                    style={{ borderColor: "var(--kh-border)" }}
                  >
                    <div>
                      <div className="text-base font-extrabold">
                        {state.owner.businessName || tr("appName")}
                      </div>
                      <div className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
                        {state.owner.name ? `${state.owner.name} • ` : ""}
                        {state.owner.mobile || "-"}
                      </div>
                      <div className="text-xs font-semibold mt-1" style={{ color: "var(--kh-accent)" }}>
                        {formatMonthLabel(month, lang)} • {customerBill.customer.name}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPayCustId(customerBill.customer.id);
                        setPayOpen(true);
                      }}
                      className="kh-btn-secondary text-xs min-h-[38px] px-3 shrink-0"
                    >
                      + {tr("addPayment")}
                    </button>
                  </div>

                  {/* Date-wise itemized table */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--kh-text-secondary)" }}>
                      {tr("itemizedDetails")}
                    </div>

                    {customerBill.entries.length === 0 && customerBill.payments.length === 0 ? (
                      <p className="text-xs py-3" style={{ color: "var(--kh-text-secondary)" }}>
                        {tr("noBillActivity")}
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs border-collapse">
                          <thead>
                            <tr
                              className="text-left border-b"
                              style={{
                                borderColor: "var(--kh-border)",
                                color: "var(--kh-text-secondary)",
                              }}
                            >
                              <th className="py-1.5 pr-2">{tr("date")}</th>
                              <th className="py-1.5 pr-2">Meal</th>
                              <th className="py-1.5 pr-2">Item</th>
                              <th className="py-1.5 pr-2 text-right">{tr("qty")}</th>
                              <th className="py-1.5 pr-2 text-right">{tr("rate")}</th>
                              <th className="py-1.5 text-right">{tr("amount")}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {customerBill.entries.map((entry) =>
                              entry.items.map((item, idx) => (
                                <tr
                                  key={`${entry.id}_${idx}`}
                                  className="border-b"
                                  style={{ borderColor: "var(--kh-border)" }}
                                >
                                  <td className="py-1.5 pr-2 whitespace-nowrap">
                                    {formatDateShort(entry.date)}
                                  </td>
                                  <td className="py-1.5 pr-2 capitalize">{tr(entry.meal)}</td>
                                  <td className="py-1.5 pr-2">
                                    {item.itemName}{" "}
                                    <span style={{ color: "var(--kh-text-secondary)" }}>
                                      ({item.plateType === "full" ? tr("full") : tr("half")})
                                    </span>
                                  </td>
                                  <td className="py-1.5 pr-2 text-right">{item.qty}</td>
                                  <td className="py-1.5 pr-2 text-right whitespace-nowrap">
                                    {formatRs(item.rate)}
                                  </td>
                                  <td className="py-1.5 text-right font-semibold whitespace-nowrap">
                                    {formatRs(item.amount)}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Month Payments List */}
                  {customerBill.payments.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--kh-text-secondary)" }}>
                        {tr("paymentsReceived")}
                      </div>
                      <div className="space-y-1">
                        {customerBill.payments.map((p) => (
                          <div
                            key={p.id}
                            className="kh-elevated rounded-lg px-3 py-1.5 flex items-center justify-between text-xs"
                          >
                            <span>
                              {formatDateShort(p.date)} • {p.mode.toUpperCase()}
                              {p.note ? ` (${p.note})` : ""}
                            </span>
                            <span className="font-bold" style={{ color: "var(--kh-accent)" }}>
                              - {formatRs(p.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Totals Breakdown */}
                  <div className="kh-elevated rounded-xl p-3.5 space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span style={{ color: "var(--kh-text-secondary)" }}>
                        {tr("previousBalance")}
                      </span>
                      <span className="font-semibold">{formatRs(customerBill.previousBalance)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span style={{ color: "var(--kh-text-secondary)" }}>
                        {tr("monthFoodTotal")}
                      </span>
                      <span className="font-semibold">{formatRs(customerBill.monthTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span style={{ color: "var(--kh-text-secondary)" }}>
                        {tr("paymentsReceived")}
                      </span>
                      <span className="font-semibold" style={{ color: "var(--kh-accent)" }}>
                        - {formatRs(customerBill.paymentsTotal)}
                      </span>
                    </div>
                    <div
                      className="flex justify-between pt-2 border-t text-base font-extrabold"
                      style={{ borderColor: "var(--kh-border)" }}
                    >
                      <span>{tr("finalDue")}</span>
                      <span
                        style={{
                          color:
                            customerBill.finalDue > 0 ? "var(--kh-warning)" : "var(--kh-accent)",
                        }}
                      >
                        {formatRs(customerBill.finalDue)}
                      </span>
                    </div>
                  </div>

                  {/* UPI QR */}
                  <div className="kh-elevated rounded-xl p-3 flex items-center gap-3">
                    {activeQrDataUrl ? (
                      <>
                        <Image
                          src={activeQrDataUrl}
                          alt="UPI QR"
                          width={96}
                          height={96}
                          unoptimized
                          className="w-24 h-24 rounded-lg bg-white p-1 shrink-0"
                        />
                        <div className="text-xs space-y-1">
                          <div className="font-bold">{tr("scanToPay")}</div>
                          <div style={{ color: "var(--kh-text-secondary)" }}>
                            UPI: {state.owner.upiId}
                          </div>
                          <div className="font-bold" style={{ color: "var(--kh-accent)" }}>
                            {formatRs(Math.max(0, customerBill.finalDue))}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center gap-2 text-xs" style={{ color: "var(--kh-text-secondary)" }}>
                        <QrCode className="w-5 h-5 shrink-0" />
                        <span>{tr("noUpiConfigured")}</span>
                      </div>
                    )}
                  </div>

                  {/* Share Actions */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => generateCustomerBillPDF(customerBill, state.owner)}
                      className="kh-btn-secondary text-xs"
                    >
                      <FileDown className="w-4 h-4" />
                      {tr("sharePdf")}
                    </button>
                    <a
                      href={buildWhatsAppCustomerBillUrl(customerBill, state.owner, lang)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="kh-btn-primary text-xs"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {tr("shareWhatsApp")}
                    </a>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* PAYMENTS & DUE LIST */}
      {subTab === "payments" && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => {
              setPayCustId(undefined);
              setPayOpen(true);
            }}
            disabled={state.customers.length === 0}
            className="kh-btn-primary w-full"
          >
            <Plus className="w-4 h-4" />
            {tr("addPayment")}
          </button>

          {/* Due list */}
          <div className="kh-card p-4 space-y-2.5">
            <h2 className="font-bold text-sm">{tr("dueListTitle")}</h2>
            {dueList.length === 0 ? (
              <div className="py-3 flex flex-col items-center text-center gap-2">
                <Image
                  src="/illustrations/empty-thali.svg"
                  alt="All dues cleared"
                  width={124}
                  height={100}
                  unoptimized
                  className="w-28 h-auto"
                />
                <p className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
                  {tr("allCleared")}
                </p>
              </div>
            ) : (
              dueList.map((d) => (
                <div
                  key={d.customer.id}
                  className="kh-elevated rounded-xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">{d.customer.name}</div>
                    <div className="text-xs font-extrabold" style={{ color: "var(--kh-warning)" }}>
                      {formatRs(d.pendingDue)}
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setPayCustId(d.customer.id);
                        setPayOpen(true);
                      }}
                      className="kh-btn-secondary text-xs min-h-[38px] px-2.5"
                    >
                      <IndianRupee className="w-3.5 h-3.5" />
                      Pay
                    </button>
                    <a
                      href={buildWhatsAppReminderUrl(
                        d.customer.name,
                        d.customer.mobile,
                        d.pendingDue,
                        state.owner
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="kh-btn-primary text-xs min-h-[38px] px-3"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      {tr("remindWhatsApp")}
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Recent Payments */}
          <div className="kh-card p-4 space-y-2.5">
            <h2 className="font-bold text-sm">{tr("recentPayments")}</h2>
            {state.payments.length === 0 ? (
              <p className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
                -
              </p>
            ) : (
              state.payments.slice(0, 30).map((p) => {
                const cust = customerMap.get(p.customerId);
                return (
                  <div
                    key={p.id}
                    className="kh-elevated rounded-xl p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm truncate">
                        {cust?.name || "Customer"} •{" "}
                        <span style={{ color: "var(--kh-accent)" }}>{formatRs(p.amount)}</span>
                      </div>
                      <div className="text-[11px]" style={{ color: "var(--kh-text-secondary)" }}>
                        {formatDateShort(p.date)} • {p.mode.toUpperCase()}
                        {p.note ? ` • ${p.note}` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePayment(p.id, p.date)}
                      aria-label={tr("delete")}
                      className="w-9 h-9 rounded-xl kh-card flex items-center justify-center shrink-0"
                      style={{ color: "var(--kh-danger)" }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      <PaymentModal
        open={payOpen}
        defaultCustomerId={payCustId}
        onClose={() => setPayOpen(false)}
      />
    </div>
  );
}
