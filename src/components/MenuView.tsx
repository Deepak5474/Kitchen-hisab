"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { Edit2, Plus, Search, Sparkles, Tag, Trash2, X } from "lucide-react";
import { useKitchen } from "@/context/KitchenContext";
import { getCategoryIconPath } from "@/lib/category-icons";
import { formatRs } from "@/lib/format";
import { MenuCategory, MenuItem } from "@/types/kitchen";

export function MenuView() {
  const {
    state,
    tr,
    saveCategory,
    deleteCategory,
    saveMenuItem,
    deleteMenuItem,
    toggleMenuItemAvailability,
    loadDemoData,
    toast,
  } = useKitchen();

  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [vegFilter, setVegFilter] = useState<"all" | "veg" | "nonveg">("all");
  const [search, setSearch] = useState("");

  // Item modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [itemName, setItemName] = useState("");
  const [itemCatId, setItemCatId] = useState("");
  const [itemVeg, setItemVeg] = useState(true);
  const [itemFullPrice, setItemFullPrice] = useState("");
  const [itemHalfPrice, setItemHalfPrice] = useState("");
  const [itemAvailable, setItemAvailable] = useState(true);

  // Category modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<MenuCategory | null>(null);
  const [catName, setCatName] = useState("");

  const categoryMap = useMemo(
    () => new Map(state.categories.map((c) => [c.id, c.name])),
    [state.categories]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.menuItems.filter((item) => {
      if (selectedCat !== "all" && item.categoryId !== selectedCat) return false;
      if (vegFilter === "veg" && !item.isVeg) return false;
      if (vegFilter === "nonveg" && item.isVeg) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.menuItems, selectedCat, vegFilter, search]);

  const openAddItem = () => {
    setEditingItem(null);
    setItemName("");
    setItemCatId(state.categories[0]?.id || "");
    setItemVeg(true);
    setItemFullPrice("");
    setItemHalfPrice("");
    setItemAvailable(true);
    setItemModalOpen(true);
  };

  const openEditItem = (item: MenuItem) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemCatId(item.categoryId);
    setItemVeg(item.isVeg);
    setItemFullPrice(String(item.fullPrice));
    setItemHalfPrice(item.halfPrice ? String(item.halfPrice) : "");
    setItemAvailable(item.available);
    setItemModalOpen(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    const fullPrice = Number(itemFullPrice);
    if (!itemName.trim() || !itemCatId || !Number.isFinite(fullPrice) || fullPrice <= 0) {
      toast("Enter valid item name and Full plate price", "error");
      return;
    }
    const halfNum = itemHalfPrice.trim() ? Number(itemHalfPrice) : null;
    saveMenuItem({
      id: editingItem?.id,
      name: itemName.trim(),
      categoryId: itemCatId,
      isVeg: itemVeg,
      fullPrice,
      halfPrice: halfNum && halfNum > 0 ? halfNum : null,
      available: itemAvailable,
    });
    setItemModalOpen(false);
    toast(tr("save") + "!", "success");
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    saveCategory({ id: editingCat?.id, name: catName.trim() });
    setEditingCat(null);
    setCatName("");
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold">{tr("menuTitle")}</h1>
          <p className="text-[11px]" style={{ color: "var(--kh-text-secondary)" }}>
            {tr("rateSnapshotNote")}
          </p>
        </div>
        <div className="flex gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setEditingCat(null);
              setCatName("");
              setCatModalOpen(true);
            }}
            className="kh-btn-secondary text-xs px-3"
          >
            <Tag className="w-4 h-4" />
            {tr("categories")}
          </button>
          <button type="button" onClick={openAddItem} className="kh-btn-primary text-xs px-3.5">
            <Plus className="w-4 h-4" />
            {tr("addItem")}
          </button>
        </div>
      </div>

      {/* Search & Veg Filter */}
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
        <select
          value={vegFilter}
          onChange={(e) => setVegFilter(e.target.value as "all" | "veg" | "nonveg")}
          className="kh-input text-xs font-semibold"
        >
          <option value="all">{tr("all")}</option>
          <option value="veg">{tr("veg")}</option>
          <option value="nonveg">{tr("nonVeg")}</option>
        </select>
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setSelectedCat("all")}
          className={`px-3.5 py-2 rounded-full text-xs font-bold shrink-0 border ${
            selectedCat === "all" ? "" : "opacity-80"
          }`}
          style={{
            background: selectedCat === "all" ? "var(--kh-accent)" : "var(--kh-bg-card)",
            color: selectedCat === "all" ? "var(--kh-accent-fg)" : "var(--kh-text-primary)",
            borderColor: "var(--kh-border)",
          }}
        >
          {tr("all")} ({state.menuItems.length})
        </button>
        {state.categories.map((cat) => {
          const active = selectedCat === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className="px-3.5 py-2 rounded-full text-xs font-bold shrink-0 border"
              style={{
                background: active ? "var(--kh-accent)" : "var(--kh-bg-card)",
                color: active ? "var(--kh-accent-fg)" : "var(--kh-text-primary)",
                borderColor: "var(--kh-border)",
              }}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {/* Item List */}
      {state.menuItems.length === 0 ? (
        <div className="kh-card p-6 text-center space-y-3 flex flex-col items-center">
          <Image
            src="/illustrations/empty-plate.svg"
            alt="No menu items"
            width={136}
            height={110}
            unoptimized
            className="w-32 h-auto"
          />
          <p className="text-sm" style={{ color: "var(--kh-text-secondary)" }}>
            {tr("noItemsYet")}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={openAddItem} className="kh-btn-primary text-xs">
              <Plus className="w-4 h-4" />
              {tr("addItem")}
            </button>
            <button
              type="button"
              onClick={() => {
                loadDemoData();
                toast(tr("demoLoaded"), "success");
              }}
              className="kh-btn-secondary text-xs"
            >
              <Sparkles className="w-4 h-4" style={{ color: "var(--kh-warning)" }} />
              {tr("loadDemoData")}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredItems.map((item) => {
            const catName = categoryMap.get(item.categoryId) || "Other";
            const catIcon = getCategoryIconPath(catName);
            return (
              <div key={item.id} className="kh-card p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <Image
                      src={catIcon}
                      alt={catName}
                      width={38}
                      height={38}
                      unoptimized
                      className="w-9 h-9 rounded-xl p-1 kh-elevated shrink-0"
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
                    <span className="font-bold text-sm leading-snug">{item.name}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleMenuItemAvailability(item.id)}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border shrink-0"
                    style={{
                      background: item.available ? "var(--kh-accent-soft)" : "var(--kh-danger-soft)",
                      color: item.available ? "var(--kh-accent)" : "var(--kh-danger)",
                      borderColor: "var(--kh-border)",
                    }}
                  >
                    {item.available ? tr("available") : tr("inactive")}
                  </button>
                </div>

                <div
                  className="flex items-center justify-between gap-2 pt-2 border-t"
                  style={{ borderColor: "var(--kh-border)" }}
                >
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      style={{
                        background: "var(--kh-bg-elevated)",
                        color: "var(--kh-text-secondary)",
                      }}
                    >
                      {catName}
                    </span>
                    <span className="font-bold" style={{ color: "var(--kh-accent)" }}>
                      {tr("full")}: {formatRs(item.fullPrice)}
                    </span>
                    {item.halfPrice ? (
                      <span style={{ color: "var(--kh-text-secondary)" }}>
                        {tr("half")}: {formatRs(item.halfPrice)}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditItem(item)}
                      aria-label={tr("edit")}
                      className="w-9 h-9 rounded-xl kh-elevated flex items-center justify-center"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMenuItem(item.id)}
                      aria-label={tr("delete")}
                      className="w-9 h-9 rounded-xl kh-elevated flex items-center justify-center"
                      style={{ color: "var(--kh-danger)" }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Item Modal */}
      {itemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm">
          <div
            className="w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4 border"
            style={{ background: "var(--kh-bg-card)", borderColor: "var(--kh-border)" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                {editingItem ? tr("editItem") : tr("addItem")}
              </h2>
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                className="w-9 h-9 rounded-xl kh-elevated flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">{tr("itemName")}</label>
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="Dal Tadka"
                  className="kh-input w-full"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">{tr("category")}</label>
                  <select
                    value={itemCatId}
                    onChange={(e) => setItemCatId(e.target.value)}
                    className="kh-input w-full"
                    required
                  >
                    {state.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold">{tr("foodType")}</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setItemVeg(true)}
                      className={`min-h-[44px] rounded-xl text-xs font-bold border ${
                        itemVeg ? "border-emerald-500 bg-emerald-500/20 text-emerald-400" : "kh-elevated"
                      }`}
                    >
                      {tr("veg")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setItemVeg(false)}
                      className={`min-h-[44px] rounded-xl text-xs font-bold border ${
                        !itemVeg ? "border-rose-500 bg-rose-500/20 text-rose-400" : "kh-elevated"
                      }`}
                    >
                      {tr("nonVeg")}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">{tr("fullPrice")}</label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    inputMode="decimal"
                    value={itemFullPrice}
                    onChange={(e) => setItemFullPrice(e.target.value)}
                    placeholder="120"
                    className="kh-input w-full"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">{tr("halfPrice")}</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    inputMode="decimal"
                    value={itemHalfPrice}
                    onChange={(e) => setItemHalfPrice(e.target.value)}
                    placeholder="70"
                    className="kh-input w-full"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between kh-elevated rounded-xl px-3.5 py-2.5 cursor-pointer">
                <span className="text-sm font-semibold">{tr("available")}</span>
                <input
                  type="checkbox"
                  checked={itemAvailable}
                  onChange={(e) => setItemAvailable(e.target.checked)}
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

      {/* Categories Manage Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm">
          <div
            className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-5 space-y-4 border"
            style={{ background: "var(--kh-bg-card)", borderColor: "var(--kh-border)" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">{tr("categories")}</h2>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="w-9 h-9 rounded-xl kh-elevated flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="flex gap-2">
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder={tr("categoryName")}
                className="kh-input flex-1"
                required
              />
              <button type="submit" className="kh-btn-primary px-4">
                {editingCat ? tr("save") : tr("add")}
              </button>
            </form>

            <div className="space-y-2">
              {state.categories.map((cat) => (
                <div
                  key={cat.id}
                  className="kh-elevated rounded-xl px-3.5 py-2.5 flex items-center justify-between"
                >
                  <span className="font-semibold text-sm">{cat.name}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCat(cat);
                        setCatName(cat.name);
                      }}
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCategory(cat.id)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center"
                      style={{ color: "var(--kh-danger)" }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
