"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  Edit2,
  IndianRupee,
  MessageCircle,
  Phone,
  Search,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { useKitchen } from "@/context/KitchenContext";
import { getCustomerTotalPending, getDueList } from "@/lib/calculations";
import { buildWhatsAppReminderUrl } from "@/lib/export";
import { formatRs } from "@/lib/format";
import { Customer } from "@/types/kitchen";
import { PaymentModal } from "@/components/PaymentModal";

export function CustomersView() {
  const {
    state,
    tr,
    saveCustomer,
    deleteCustomer,
    toggleCustomerActive,
    toast,
  } = useKitchen();

  const [subTab, setSubTab] = useState<"customers" | "dues">("customers");
  const [search, setSearch] = useState("");

  // Customer modal
  const [custModalOpen, setCustModalOpen] = useState(false);
  const [editingCust, setEditingCust] = useState<Customer | null>(null);
  const [cName, setCName] = useState("");
  const [cMobile, setCMobile] = useState("");
  const [cOpening, setCOpening] = useState("0");
  const [cActive, setCActive] = useState(true);

  // Payment modal
  const [payModalCustId, setPayModalCustId] = useState<string | undefined>(undefined);
  const [payModalOpen, setPayModalOpen] = useState(false);

  const dueList = useMemo(
    () => getDueList(state.customers, state.entries, state.payments),
    [state.customers, state.entries, state.payments]
  );

  const dueMap = useMemo(() => {
    const m = new Map<string, number>();
    state.customers.forEach((c) => {
      m.set(c.id, getCustomerTotalPending(c, state.entries, state.payments).pendingDue);
    });
    return m;
  }, [state.customers, state.entries, state.payments]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.customers;
    return state.customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.mobile.toLowerCase().includes(q)
    );
  }, [state.customers, search]);

  const openAddCustomer = () => {
    setEditingCust(null);
    setCName("");
    setCMobile("");
    setCOpening("0");
    setCActive(true);
    setCustModalOpen(true);
  };

  const openEditCustomer = (c: Customer) => {
    setEditingCust(c);
    setCName(c.name);
    setCMobile(c.mobile);
    setCOpening(String(c.openingBalance));
    setCActive(c.active);
    setCustModalOpen(true);
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    saveCustomer({
      id: editingCust?.id,
      name: cName.trim(),
      mobile: cMobile.trim(),
      openingBalance: Number(cOpening) || 0,
      active: cActive,
    });
    setCustModalOpen(false);
    toast(tr("save") + "!", "success");
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation Pills */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setSubTab("customers")}
          className={subTab === "customers" ? "kh-btn-primary text-xs" : "kh-btn-secondary text-xs"}
        >
          {tr("customersTitle")} ({state.customers.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("dues")}
          className={subTab === "dues" ? "kh-btn-primary text-xs" : "kh-btn-secondary text-xs"}
        >
          {tr("dueListTitle")} ({dueList.length})
        </button>
      </div>

      {/* CUSTOMERS SUB-TAB */}
      {subTab === "customers" && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: "var(--kh-text-secondary)" }}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tr("search")}
                className="kh-input w-full pl-9"
              />
            </div>
            <button type="button" onClick={openAddCustomer} className="kh-btn-primary text-xs px-3.5 shrink-0">
              <UserPlus className="w-4 h-4" />
              {tr("add")}
            </button>
          </div>

          {filteredCustomers.length === 0 ? (
            <div className="kh-card p-6 text-center flex flex-col items-center gap-2.5">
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
            <div className="space-y-2.5">
              {filteredCustomers.map((c) => {
                const due = dueMap.get(c.id) ?? 0;
                return (
                  <div key={c.id} className="kh-card p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-sm truncate">{c.name}</div>
                        <div className="text-xs flex items-center gap-3" style={{ color: "var(--kh-text-secondary)" }}>
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {c.mobile || "-"}
                          </span>
                          <span>
                            {tr("pendingDue")}:{" "}
                            <strong
                              style={{
                                color: due > 0 ? "var(--kh-warning)" : "var(--kh-accent)",
                              }}
                            >
                              {formatRs(due)}
                            </strong>
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleCustomerActive(c.id)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold border shrink-0"
                        style={{
                          background: c.active ? "var(--kh-accent-soft)" : "var(--kh-danger-soft)",
                          color: c.active ? "var(--kh-accent)" : "var(--kh-danger)",
                          borderColor: "var(--kh-border)",
                        }}
                      >
                        {c.active ? tr("active") : tr("inactive")}
                      </button>
                    </div>

                    <div className="flex items-center gap-2 pt-1 border-t" style={{ borderColor: "var(--kh-border)" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setPayModalCustId(c.id);
                          setPayModalOpen(true);
                        }}
                        className="kh-btn-secondary flex-1 text-xs min-h-[38px]"
                      >
                        <IndianRupee className="w-3.5 h-3.5" style={{ color: "var(--kh-accent)" }} />
                        {tr("addPayment")}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditCustomer(c)}
                        aria-label={tr("edit")}
                        className="w-10 h-10 rounded-xl kh-elevated flex items-center justify-center"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCustomer(c.id)}
                        aria-label={tr("delete")}
                        className="w-10 h-10 rounded-xl kh-elevated flex items-center justify-center"
                        style={{ color: "var(--kh-danger)" }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* DUE LIST SUB-TAB */}
      {subTab === "dues" && (
        <div className="space-y-2.5">
          {dueList.length === 0 ? (
            <div className="kh-card p-6 text-center flex flex-col items-center gap-2.5">
              <Image
                src="/illustrations/empty-thali.svg"
                alt="All dues cleared"
                width={136}
                height={110}
                unoptimized
                className="w-32 h-auto"
              />
              <p className="text-sm" style={{ color: "var(--kh-text-secondary)" }}>
                {tr("allCleared")}
              </p>
            </div>
          ) : (
            dueList.map((d) => {
              const waUrl = buildWhatsAppReminderUrl(
                d.customer.name,
                d.customer.mobile,
                d.pendingDue,
                state.owner
              );
              return (
                <div key={d.customer.id} className="kh-card p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-bold text-sm truncate">{d.customer.name}</div>
                    <div className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
                      {d.customer.mobile || "-"}
                    </div>
                    <div className="text-sm font-extrabold" style={{ color: "var(--kh-warning)" }}>
                      {formatRs(d.pendingDue)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setPayModalCustId(d.customer.id);
                        setPayModalOpen(true);
                      }}
                      className="kh-btn-secondary text-xs px-3 min-h-[40px]"
                    >
                      + {tr("cash")}/{tr("upi")}
                    </button>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="kh-btn-primary text-xs px-3 min-h-[40px]"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {tr("remindWhatsApp")}
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Customer Modal */}
      {custModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm">
          <div
            className="w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4 border"
            style={{ background: "var(--kh-bg-card)", borderColor: "var(--kh-border)" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                {editingCust ? tr("editCustomer") : tr("addCustomer")}
              </h2>
              <button
                type="button"
                onClick={() => setCustModalOpen(false)}
                className="w-9 h-9 rounded-xl kh-elevated flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">{tr("customerName")}</label>
                <input
                  type="text"
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  className="kh-input w-full"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">{tr("mobile")}</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={cMobile}
                  onChange={(e) => setCMobile(e.target.value)}
                  className="kh-input w-full"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">{tr("openingBalance")}</label>
                <input
                  type="number"
                  step="0.5"
                  value={cOpening}
                  onChange={(e) => setCOpening(e.target.value)}
                  className="kh-input w-full"
                />
              </div>

              <label className="flex items-center justify-between kh-elevated rounded-xl px-3.5 py-2.5 cursor-pointer">
                <span className="text-sm font-semibold">{tr("active")}</span>
                <input
                  type="checkbox"
                  checked={cActive}
                  onChange={(e) => setCActive(e.target.checked)}
                  className="w-5 h-5 accent-emerald-500"
                />
              </label>

              <button type="submit" className="kh-btn-primary w-full">
                {tr("save")}
              </button>
            </form>
          </div>
        </div>
      )}

      <PaymentModal
        open={payModalOpen}
        defaultCustomerId={payModalCustId}
        onClose={() => setPayModalOpen(false)}
      />
    </div>
  );
}
