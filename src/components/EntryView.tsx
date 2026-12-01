"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  ChefHat,
  Edit2,
  Minus,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { useKitchen } from "@/context/KitchenContext";
import { getKitchenPrepSummary } from "@/lib/calculations";
import { getCategoryIconPath } from "@/lib/category-icons";
import {
  formatDateShort,
  formatRs,
  getDefaultMealByTime,
  shiftDateISO,
  todayISO,
} from "@/lib/format";
import { MealType, MenuItem, OrderEntry, OrderEntryItem, PlateType } from "@/types/kitchen";

type EntryMode = "daily" | "prep";

export function EntryView() {
  const {
    state,
    tr,
    saveEntry,
    deleteEntry,
    requestAdminPin,
    toast,
  } = useKitchen();

  const [mode, setMode] = useState<EntryMode>("daily");
  const [date, setDate] = useState<string>(() => todayISO());
  const [meal, setMeal] = useState<MealType>(() => getDefaultMealByTime());

  // Daily single-customer state
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [custSearch, setCustSearch] = useState("");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [cart, setCart] = useState<OrderEntryItem[]>([]);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);

  const activeCustomers = useMemo(
    () => state.customers.filter((c) => c.active),
    [state.customers]
  );

  // Keep selected customer valid
  const effectiveCustomerId = useMemo(() => {
    if (selectedCustomerId && state.customers.some((c) => c.id === selectedCustomerId)) {
      return selectedCustomerId;
    }
    return activeCustomers[0]?.id || "";
  }, [selectedCustomerId, state.customers, activeCustomers]);

  const categoryMap = useMemo(
    () => new Map(state.categories.map((c) => [c.id, c.name])),
    [state.categories]
  );

  const customerMap = useMemo(
    () => new Map(state.customers.map((c) => [c.id, c])),
    [state.customers]
  );

  const availableItems = useMemo(
    () => state.menuItems.filter((m) => m.available),
    [state.menuItems]
  );

  const filteredMenuItems = useMemo(() => {
    if (catFilter === "all") return availableItems;
    return availableItems.filter((m) => m.categoryId === catFilter);
  }, [availableItems, catFilter]);

  const filteredCustomersForChips = useMemo(() => {
    const q = custSearch.trim().toLowerCase();
    if (!q) return activeCustomers;
    return activeCustomers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.mobile.toLowerCase().includes(q)
    );
  }, [activeCustomers, custSearch]);

  const adjustCartItem = (
    current: OrderEntryItem[],
    item: MenuItem,
    plateType: PlateType,
    delta: number
  ): OrderEntryItem[] => {
    const rate = plateType === "full" ? item.fullPrice : item.halfPrice ?? item.fullPrice;
    const idx = current.findIndex(
      (x) => x.itemId === item.id && x.plateType === plateType
    );
    if (idx === -1) {
      if (delta <= 0) return current;
      return [
        ...current,
        {
          itemId: item.id,
          itemName: item.name,
          categoryName: categoryMap.get(item.categoryId) || "Other",
          isVeg: item.isVeg,
          plateType,
          qty: delta,
          rate,
          amount: delta * rate,
        },
      ];
    }
    const nextQty = current[idx].qty + delta;
    if (nextQty <= 0) {
      return current.filter((_, i) => i !== idx);
    }
    return current.map((x, i) =>
      i === idx
        ? {
            ...x,
            qty: nextQty,
            rate,
            amount: nextQty * rate,
          }
        : x
    );
  };

  const getCartQty = (current: OrderEntryItem[], itemId: string, plateType: PlateType) => {
    return current.find((x) => x.itemId === itemId && x.plateType === plateType)?.qty ?? 0;
  };

  const cartTotal = useMemo(
    () => cart.reduce((sum, i) => sum + i.amount, 0),
    [cart]
  );

  const handleRepeatYesterday = () => {
    if (!effectiveCustomerId) return;
    const prevDate = shiftDateISO(date, -1);
    const prevEntry = state.entries.find(
      (e) => e.customerId === effectiveCustomerId && e.date === prevDate && e.meal === meal
    );
    if (!prevEntry || prevEntry.items.length === 0) {
      toast(tr("repeatNotFound"), "info");
      return;
    }
    const itemById = new Map(state.menuItems.map((m) => [m.id, m]));
    const copied: OrderEntryItem[] = prevEntry.items.map((old) => {
      const live = itemById.get(old.itemId);
      const rate = live
        ? old.plateType === "half" && live.halfPrice
          ? live.halfPrice
          : live.fullPrice
        : old.rate;
      return {
        ...old,
        rate,
        amount: old.qty * rate,
      };
    });
    setCart(copied);
    toast(tr("repeatSuccess"), "success");
  };

  const handleSaveDaily = () => {
    if (!effectiveCustomerId) {
      toast("Select a customer first", "error");
      return;
    }
    if (cart.length === 0) {
      toast("Tap at least one item", "error");
      return;
    }
    saveEntry({
      id: editingEntryId || undefined,
      date,
      meal,
      customerId: effectiveCustomerId,
      items: cart,
      totalAmount: cartTotal,
    });
    toast(editingEntryId ? tr("entryUpdated") : tr("entrySaved"), "success");
    setCart([]);
    setEditingEntryId(null);
  };

  const savedEntriesForSlot = useMemo(
    () => state.entries.filter((e) => e.date === date && e.meal === meal),
    [state.entries, date, meal]
  );

  const handleEditSavedEntry = async (entry: OrderEntry) => {
    if (entry.date !== todayISO()) {
      const ok = await requestAdminPin(tr("backdatedPinRequired"));
      if (!ok) return;
    }
    setEditingEntryId(entry.id);
    setSelectedCustomerId(entry.customerId);
    setCart(entry.items);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteSavedEntry = async (entry: OrderEntry) => {
    if (entry.date !== todayISO()) {
      const ok = await requestAdminPin(tr("backdatedPinRequired"));
      if (!ok) return;
    }
    deleteEntry(entry.id);
    if (editingEntryId === entry.id) {
      setEditingEntryId(null);
      setCart([]);
    }
    toast(tr("entryDeleted"), "info");
  };

  // KITCHEN PREP SUMMARY
  const prepSummary = useMemo(
    () => getKitchenPrepSummary(date, meal, state.entries, state.categories),
    [date, meal, state.entries, state.categories]
  );

  const meals: Array<{ id: MealType; label: string }> = [
    { id: "breakfast", label: tr("breakfast") },
    { id: "lunch", label: tr("lunch") },
    { id: "dinner", label: tr("dinner") },
  ];

  return (
    <div className="space-y-3.5 pb-20">
      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMode("daily")}
          className={mode === "daily" ? "kh-btn-primary text-xs" : "kh-btn-secondary text-xs"}
        >
          {tr("dailyEntry")}
        </button>
        <button
          type="button"
          onClick={() => setMode("prep")}
          className={mode === "prep" ? "kh-btn-primary text-xs" : "kh-btn-secondary text-xs"}
        >
          <ChefHat className="w-3.5 h-3.5" />
          {tr("kitchenPrep")}
        </button>
      </div>

      {/* Date & Meal Bar */}
      <div className="kh-card p-3 space-y-2.5">
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="kh-input flex-1 text-sm font-bold"
          />
          {date !== todayISO() && (
            <button
              type="button"
              onClick={() => setDate(todayISO())}
              className="kh-btn-secondary text-xs px-3"
            >
              Today
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {meals.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMeal(m.id)}
              className="min-h-[42px] rounded-xl text-xs font-bold border transition-colors"
              style={{
                background: meal === m.id ? "var(--kh-accent)" : "var(--kh-bg-elevated)",
                color: meal === m.id ? "var(--kh-accent-fg)" : "var(--kh-text-primary)",
                borderColor: "var(--kh-border)",
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* MODE 1: DAILY ENTRY */}
      {mode === "daily" && (
        <>
          {editingEntryId && (
            <div
              className="rounded-xl px-3.5 py-2.5 flex items-center justify-between border"
              style={{
                background: "var(--kh-warning-soft)",
                borderColor: "var(--kh-warning)",
              }}
            >
              <span className="text-xs font-bold">
                {tr("edit")}: {customerMap.get(effectiveCustomerId)?.name || ""}
              </span>
              <button
                type="button"
                onClick={() => {
                  setEditingEntryId(null);
                  setCart([]);
                }}
                className="text-xs font-bold inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> {tr("cancel")}
              </button>
            </div>
          )}

          {/* Customer Picker + Kal Jaisa Repeat */}
          <div className="kh-card p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--kh-text-secondary)" }}>
                {tr("selectCustomer")}
              </span>
              <button
                type="button"
                onClick={handleRepeatYesterday}
                disabled={!effectiveCustomerId}
                className="kh-btn-secondary text-xs min-h-[36px] px-3"
                style={{ color: "var(--kh-accent)" }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tr("repeatYesterday")}
              </button>
            </div>

            {activeCustomers.length === 0 ? (
              <div className="py-3 flex flex-col items-center text-center gap-2">
                <Image
                  src="/illustrations/empty-tiffin.svg"
                  alt="No customers"
                  width={110}
                  height={90}
                  unoptimized
                  className="w-24 h-auto"
                />
                <p className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
                  {tr("noCustomersYet")}
                </p>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  value={custSearch}
                  onChange={(e) => setCustSearch(e.target.value)}
                  placeholder={tr("search")}
                  className="kh-input w-full text-xs min-h-[38px]"
                />
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {filteredCustomersForChips.map((c) => {
                    const selected = c.id === effectiveCustomerId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCustomerId(c.id)}
                        className="px-3.5 py-2.5 rounded-xl text-xs font-bold shrink-0 border transition-all min-h-[42px]"
                        style={{
                          background: selected ? "var(--kh-accent)" : "var(--kh-bg-elevated)",
                          color: selected ? "var(--kh-accent-fg)" : "var(--kh-text-primary)",
                          borderColor: selected ? "var(--kh-accent)" : "var(--kh-border)",
                        }}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Category Filter Pills */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setCatFilter("all")}
              className="px-3.5 py-2 rounded-full text-xs font-bold shrink-0 border"
              style={{
                background: catFilter === "all" ? "var(--kh-accent)" : "var(--kh-bg-card)",
                color: catFilter === "all" ? "var(--kh-accent-fg)" : "var(--kh-text-primary)",
                borderColor: "var(--kh-border)",
              }}
            >
              {tr("all")}
            </button>
            {state.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCatFilter(cat.id)}
                className="px-3.5 py-2 rounded-full text-xs font-bold shrink-0 border"
                style={{
                  background: catFilter === cat.id ? "var(--kh-accent)" : "var(--kh-bg-card)",
                  color: catFilter === cat.id ? "var(--kh-accent-fg)" : "var(--kh-text-primary)",
                  borderColor: "var(--kh-border)",
                }}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Menu Items Fast Tap Grid */}
          {availableItems.length === 0 ? (
            <div className="kh-card p-5 flex flex-col items-center text-center gap-2">
              <Image
                src="/illustrations/empty-plate.svg"
                alt="No menu items"
                width={120}
                height={96}
                unoptimized
                className="w-28 h-auto"
              />
              <p className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
                {tr("noItemsYet")}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredMenuItems.map((item) => {
                const fullQty = getCartQty(cart, item.id, "full");
                const halfQty = getCartQty(cart, item.id, "half");
                const activeCount = fullQty + halfQty;
                const catName = categoryMap.get(item.categoryId) || "";
                const catIcon = getCategoryIconPath(catName);
                return (
                  <div
                    key={item.id}
                    className="kh-card p-3 space-y-2 border-2 transition-colors"
                    style={{
                      borderColor: activeCount > 0 ? "var(--kh-accent)" : "var(--kh-border)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Image
                          src={catIcon}
                          alt={catName || item.name}
                          width={30}
                          height={30}
                          unoptimized
                          className="w-7 h-7 rounded-lg p-0.5 kh-elevated shrink-0"
                        />
                        <span
                          className={`w-3.5 h-3.5 rounded-xs border-2 flex items-center justify-center shrink-0 ${
                            item.isVeg ? "border-emerald-500" : "border-rose-500"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              item.isVeg ? "bg-emerald-500" : "bg-rose-500"
                            }`}
                          />
                        </span>
                        <span className="font-bold text-sm truncate">{item.name}</span>
                      </div>
                      <span
                        className="text-[11px] font-semibold shrink-0"
                        style={{ color: "var(--kh-text-secondary)" }}
                      >
                        {catName}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Full plate stepper */}
                      <PlateStepper
                        label={`${tr("full")} ${formatRs(item.fullPrice)}`}
                        qty={fullQty}
                        onAdd={() => setCart((prev) => adjustCartItem(prev, item, "full", 1))}
                        onSub={() => setCart((prev) => adjustCartItem(prev, item, "full", -1))}
                      />

                      {/* Half plate stepper if available */}
                      {item.halfPrice ? (
                        <PlateStepper
                          label={`${tr("half")} ${formatRs(item.halfPrice)}`}
                          qty={halfQty}
                          onAdd={() => setCart((prev) => adjustCartItem(prev, item, "half", 1))}
                          onSub={() => setCart((prev) => adjustCartItem(prev, item, "half", -1))}
                        />
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Saved Entries for selected date & meal */}
          <div className="space-y-2 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--kh-text-secondary)" }}>
              {tr("savedEntriesFor")} ({formatDateShort(date)} • {tr(meal)})
            </h3>
            {savedEntriesForSlot.length === 0 ? (
              <div className="kh-card p-5 flex flex-col items-center text-center gap-2">
                <Image
                  src="/illustrations/empty-pot.svg"
                  alt="No entries"
                  width={120}
                  height={98}
                  unoptimized
                  className="w-28 h-auto"
                />
                <p className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
                  {tr("noEntriesForMeal")}
                </p>
              </div>
            ) : (
              savedEntriesForSlot.map((entry) => {
                const cust = customerMap.get(entry.customerId);
                return (
                  <div key={entry.id} className="kh-card p-3 flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="font-bold text-sm">{cust?.name || "Customer"}</div>
                      <div className="text-xs leading-relaxed" style={{ color: "var(--kh-text-secondary)" }}>
                        {entry.items
                          .map(
                            (i) =>
                              `${i.qty}× ${i.itemName} (${i.plateType === "full" ? tr("full") : tr("half")})`
                          )
                          .join(", ")}
                      </div>
                      <div className="text-xs font-extrabold" style={{ color: "var(--kh-accent)" }}>
                        {formatRs(entry.totalAmount)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditSavedEntry(entry)}
                        aria-label={tr("edit")}
                        className="w-9 h-9 rounded-xl kh-elevated flex items-center justify-center"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedEntry(entry)}
                        aria-label={tr("delete")}
                        className="w-9 h-9 rounded-xl kh-elevated flex items-center justify-center"
                        style={{ color: "var(--kh-danger)" }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Sticky Running Total + Save Bar */}
          <div className="fixed bottom-[68px] left-1/2 -translate-x-1/2 w-full max-w-xl px-3.5 z-20">
            <div
              className="kh-card px-4 py-2.5 flex items-center justify-between gap-3 border-2 backdrop-blur-xl"
              style={{
                borderColor: "var(--kh-accent)",
                background: "var(--kh-bg-nav)",
              }}
            >
              <div>
                <div className="text-[11px]" style={{ color: "var(--kh-text-secondary)" }}>
                  {cart.reduce((s, i) => s + i.qty, 0)} {tr("qty")} •{" "}
                  {customerMap.get(effectiveCustomerId)?.name || "-"}
                </div>
                <div className="text-lg font-extrabold" style={{ color: "var(--kh-accent)" }}>
                  {formatRs(cartTotal)}
                </div>
              </div>
              <button
                type="button"
                onClick={handleSaveDaily}
                disabled={cart.length === 0 || !effectiveCustomerId}
                className="kh-btn-primary px-5"
              >
                <Save className="w-4 h-4" />
                {editingEntryId ? tr("updateEntry") : tr("saveEntry")}
              </button>
            </div>
          </div>
        </>
      )}

      {/* MODE 2: KITCHEN PREP */}
      {mode === "prep" && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="kh-card p-3 text-center">
              <div className="text-[11px]" style={{ color: "var(--kh-text-secondary)" }}>
                {tr("ordersCount")}
              </div>
              <div className="text-xl font-extrabold">{prepSummary.totalEntries}</div>
            </div>
            <div className="kh-card p-3 text-center">
              <div className="text-[11px]" style={{ color: "var(--kh-text-secondary)" }}>
                {tr("fullPlates")}
              </div>
              <div className="text-xl font-extrabold" style={{ color: "var(--kh-accent)" }}>
                {prepSummary.totalFullPlates}
              </div>
            </div>
            <div className="kh-card p-3 text-center">
              <div className="text-[11px]" style={{ color: "var(--kh-text-secondary)" }}>
                {tr("halfPlates")}
              </div>
              <div className="text-xl font-extrabold" style={{ color: "var(--kh-warning)" }}>
                {prepSummary.totalHalfPlates}
              </div>
            </div>
          </div>

          <div className="kh-card p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm">{tr("prepTitle")}</h2>
              <span className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
                {formatDateShort(date)} • {tr(meal)}
              </span>
            </div>

            {prepSummary.rows.length === 0 ? (
              <div className="py-4 flex flex-col items-center text-center gap-2">
                <Image
                  src="/illustrations/empty-pot.svg"
                  alt="No prep items"
                  width={120}
                  height={98}
                  unoptimized
                  className="w-28 h-auto"
                />
                <p className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
                  {tr("noPrepItems")}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {prepSummary.rows.map((r) => (
                  <div
                    key={r.itemId}
                    className="kh-elevated rounded-xl px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-3 h-3 rounded-xs border-2 flex items-center justify-center shrink-0 ${
                            r.isVeg ? "border-emerald-500" : "border-rose-500"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              r.isVeg ? "bg-emerald-500" : "bg-rose-500"
                            }`}
                          />
                        </span>
                        <span className="font-bold text-sm truncate">{r.itemName}</span>
                      </div>
                      <div className="text-[11px]" style={{ color: "var(--kh-text-secondary)" }}>
                        {r.categoryName}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="px-2.5 py-1 rounded-lg text-xs font-extrabold"
                        style={{
                          background: "var(--kh-accent-soft)",
                          color: "var(--kh-accent)",
                        }}
                      >
                        {tr("full")}: {r.fullCount}
                      </span>
                      <span
                        className="px-2.5 py-1 rounded-lg text-xs font-extrabold"
                        style={{
                          background: "var(--kh-warning-soft)",
                          color: "var(--kh-warning)",
                        }}
                      >
                        {tr("half")}: {r.halfCount}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function PlateStepper({
  label,
  qty,
  onAdd,
  onSub,
}: {
  label: string;
  qty: number;
  onAdd: () => void;
  onSub: () => void;
}) {
  return (
    <div
      className="flex items-center rounded-xl border overflow-hidden"
      style={{
        background: qty > 0 ? "var(--kh-accent-soft)" : "var(--kh-bg-elevated)",
        borderColor: qty > 0 ? "var(--kh-accent)" : "var(--kh-border)",
      }}
    >
      <button
        type="button"
        onClick={onSub}
        disabled={qty === 0}
        aria-label="Decrease"
        className="w-10 h-10 flex items-center justify-center disabled:opacity-35"
      >
        <Minus className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onAdd}
        className="px-2.5 h-10 text-xs font-bold flex items-center gap-1.5"
      >
        <span>{label}</span>
        {qty > 0 && (
          <span
            className="px-1.5 py-0.5 rounded-md text-[11px] font-extrabold"
            style={{ background: "var(--kh-accent)", color: "var(--kh-accent-fg)" }}
          >
            {qty}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={onAdd}
        aria-label="Increase"
        className="w-10 h-10 flex items-center justify-center"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}
