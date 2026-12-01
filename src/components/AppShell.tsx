"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  BarChart3,
  BookOpenCheck,
  Download,
  Lock,
  Menu,
  Moon,
  Palette,
  ReceiptIndianRupee,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Sunrise,
  Upload,
  User,
  Users,
  Utensils,
  X,
} from "lucide-react";
import { useKitchen } from "@/context/KitchenContext";
import { THEMES } from "@/lib/themes";
import { generateUpiQrDataUrl } from "@/lib/export";
import { TabId } from "@/types/kitchen";
import { ChefLogo } from "@/components/ChefLogo";

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    state,
    activeTab,
    setActiveTab,
    drawerOpen,
    setDrawerOpen,
    drawerPage,
    setDrawerPage,
    lang,
    setLanguage,
    tr,
    lockApp,
    toasts,
    loadDemoData,
    toast,
  } = useKitchen();

  const [greetingPeriod] = useState<"morning" | "lunch" | "dinner">(() => {
    const h = new Date().getHours();
    if (h < 12) return "morning";
    if (h < 17) return "lunch";
    return "dinner";
  });

  const greetingLabel =
    greetingPeriod === "morning"
      ? tr("greetingMorning")
      : greetingPeriod === "lunch"
        ? tr("greetingLunch")
        : tr("greetingDinner");

  const GreetingIcon =
    greetingPeriod === "morning" ? Sunrise : greetingPeriod === "lunch" ? Sun : Moon;

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: "entry", label: tr("tabEntry"), icon: <BookOpenCheck className="w-5 h-5" /> },
    { id: "customers", label: tr("tabCustomers"), icon: <Users className="w-5 h-5" /> },
    { id: "bills", label: tr("tabBills"), icon: <ReceiptIndianRupee className="w-5 h-5" /> },
    { id: "reports", label: tr("tabReports"), icon: <BarChart3 className="w-5 h-5" /> },
    { id: "menu", label: tr("tabMenu"), icon: <Utensils className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen w-full flex flex-col items-center">
      {/* Mobile-first shell container */}
      <div className="w-full max-w-xl min-h-screen flex flex-col relative pb-24">
        {/* Top Bar */}
        <header
          className="sticky top-0 z-30 px-3.5 py-2.5 flex items-center justify-between border-b backdrop-blur-md"
          style={{
            background: "var(--kh-bg-nav)",
            borderColor: "var(--kh-border)",
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
              className="w-11 h-11 rounded-xl flex items-center justify-center kh-elevated shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            {state.owner.photo ? (
              <Image
                src={state.owner.photo}
                alt="Owner"
                width={36}
                height={36}
                unoptimized
                className="w-9 h-9 rounded-full object-cover border shrink-0"
                style={{ borderColor: "var(--kh-border)" }}
              />
            ) : (
              <ChefLogo className="w-9 h-9 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="font-extrabold text-sm sm:text-base truncate leading-tight">
                {state.owner.businessName || tr("appName")}
              </div>
              <div
                className="text-[11px] truncate inline-flex items-center gap-1 font-semibold"
                style={{ color: "var(--kh-accent)" }}
              >
                <GreetingIcon className="w-3 h-3 shrink-0" />
                <span>{greetingLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLanguage(lang === "en" ? "hi" : "en")}
              className="kh-elevated px-2.5 h-9 rounded-xl text-xs font-bold"
              title="Toggle Hindi / English"
            >
              {lang === "en" ? "हिंदी" : "EN"}
            </button>
            <button
              type="button"
              onClick={lockApp}
              aria-label={tr("lockApp")}
              title={tr("lockApp")}
              className="kh-elevated w-9 h-9 rounded-xl flex items-center justify-center"
            >
              <Lock className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Screen Content (food pattern on Home/Entry screen only) */}
        <main
          className={`flex-1 p-3.5 space-y-4 ${
            activeTab === "entry" ? "kh-home-pattern" : ""
          }`}
        >
          {children}
        </main>

        {/* Bottom Tab Bar */}
        <nav
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-xl z-30 border-t backdrop-blur-md px-1.5 py-1.5 grid grid-cols-5 gap-1"
          style={{
            background: "var(--kh-bg-nav)",
            borderColor: "var(--kh-border)",
          }}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="flex flex-col items-center justify-center py-1.5 px-1 rounded-xl min-h-[54px] transition-colors"
                style={{
                  background: active ? "var(--kh-accent-soft)" : "transparent",
                  color: active ? "var(--kh-accent)" : "var(--kh-text-secondary)",
                }}
              >
                {tab.icon}
                <span className="text-[11px] font-bold mt-0.5 leading-tight truncate max-w-full">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Top-left Slide-In Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            className="relative z-50 w-[84%] max-w-xs h-full flex flex-col border-r p-4 space-y-4 overflow-y-auto"
            style={{
              background: "var(--kh-bg-card)",
              borderColor: "var(--kh-border)",
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {state.owner.photo ? (
                  <Image
                    src={state.owner.photo}
                    alt="Owner"
                    width={44}
                    height={44}
                    unoptimized
                    className="w-11 h-11 rounded-full object-cover border"
                    style={{ borderColor: "var(--kh-border)" }}
                  />
                ) : (
                  <ChefLogo className="w-11 h-11 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">
                    {state.owner.businessName || tr("appName")}
                  </div>
                  <div className="text-xs truncate" style={{ color: "var(--kh-text-secondary)" }}>
                    {state.owner.name || state.owner.mobile || tr("ownerProfile")}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-9 h-9 rounded-xl kh-elevated flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t" style={{ borderColor: "var(--kh-border)" }}>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setDrawerPage("owner");
                }}
                className="w-full kh-btn-secondary justify-start"
              >
                <User className="w-4 h-4" style={{ color: "var(--kh-accent)" }} />
                <span>{tr("ownerProfile")}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setDrawerPage("settings");
                }}
                className="w-full kh-btn-secondary justify-start"
              >
                <Settings className="w-4 h-4" style={{ color: "var(--kh-accent)" }} />
                <span>{tr("settings")}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  loadDemoData();
                  setDrawerOpen(false);
                  toast(tr("demoLoaded"), "success");
                }}
                className="w-full kh-btn-secondary justify-start"
              >
                <Sparkles className="w-4 h-4" style={{ color: "var(--kh-warning)" }} />
                <span>{tr("loadDemoData")}</span>
              </button>

              <button
                type="button"
                onClick={lockApp}
                className="w-full kh-btn-secondary justify-start"
              >
                <Lock className="w-4 h-4" style={{ color: "var(--kh-danger)" }} />
                <span>{tr("lockApp")}</span>
              </button>
            </div>

            <div className="mt-auto pt-4 border-t text-xs space-y-1" style={{ borderColor: "var(--kh-border)", color: "var(--kh-text-secondary)" }}>
              <div className="font-semibold">{tr("appName")}</div>
              <div>{tr("installTip")}</div>
            </div>
          </aside>
        </div>
      )}

      {/* Owner Profile / Settings Full-Screen Modal */}
      {drawerPage === "owner" && <OwnerProfileModal />}
      {drawerPage === "settings" && <SettingsModal />}

      {/* Toasts */}
      <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-[90%] max-w-sm pointer-events-none">
        {toasts.map((item) => (
          <div
            key={item.id}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold shadow-lg text-center border"
            style={{
              background:
                item.kind === "error"
                  ? "var(--kh-danger)"
                  : item.kind === "info"
                    ? "var(--kh-bg-elevated)"
                    : "var(--kh-accent)",
              color:
                item.kind === "info" ? "var(--kh-text-primary)" : "var(--kh-accent-fg)",
              borderColor: "var(--kh-border)",
            }}
          >
            {item.text}
          </div>
        ))}
      </div>
    </div>
  );
}

function OwnerProfileModal() {
  const { state, updateOwner, setDrawerPage, tr, toast } = useKitchen();
  const [name, setName] = useState(state.owner.name);
  const [businessName, setBusinessName] = useState(state.owner.businessName);
  const [mobile, setMobile] = useState(state.owner.mobile);
  const [upiId, setUpiId] = useState(state.owner.upiId);
  const [photo, setPhoto] = useState<string | null>(state.owner.photo);
  const [qrPreview, setQrPreview] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    if (!upiId.trim()) return;
    generateUpiQrDataUrl({ name, businessName, mobile, photo, upiId })
      .then((url) => {
        if (active) setQrPreview(url);
      })
      .catch(() => {
        if (active) setQrPreview("");
      });
    return () => {
      active = false;
    };
  }, [upiId, businessName, name, mobile, photo]);

  const effectiveQrPreview = upiId.trim() ? qrPreview : "";

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxSide = 256;
        const ratio = Math.min(maxSide / img.width, maxSide / img.height, 1);
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setPhoto(canvas.toDataURL("image/jpeg", 0.8));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateOwner({
      name: name.trim(),
      businessName: businessName.trim() || "Kitchen Hisaab",
      mobile: mobile.trim(),
      upiId: upiId.trim(),
      photo,
    });
    toast(tr("save") + "!", "success");
    setDrawerPage("none");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-5 space-y-4 border"
        style={{ background: "var(--kh-bg-card)", borderColor: "var(--kh-border)" }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <User className="w-5 h-5" style={{ color: "var(--kh-accent)" }} />
            {tr("ownerProfile")}
          </h2>
          <button
            type="button"
            onClick={() => setDrawerPage("none")}
            className="w-9 h-9 rounded-xl kh-elevated flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5">
          {/* Photo */}
          <div className="flex items-center gap-3">
            {photo ? (
              <Image
                src={photo}
                alt="Owner"
                width={64}
                height={64}
                unoptimized
                className="w-16 h-16 rounded-full object-cover border"
                style={{ borderColor: "var(--kh-border)" }}
              />
            ) : (
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: "var(--kh-accent-soft)", color: "var(--kh-accent)" }}
              >
                <User className="w-7 h-7" />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="kh-btn-secondary text-xs"
              >
                {tr("uploadPhoto")}
              </button>
              {photo && (
                <button
                  type="button"
                  onClick={() => setPhoto(null)}
                  className="kh-btn-secondary text-xs"
                  style={{ color: "var(--kh-danger)" }}
                >
                  {tr("removePhoto")}
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">{tr("businessName")}</label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="kh-input w-full"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">{tr("ownerName")}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="kh-input w-full"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">{tr("mobile")}</label>
            <input
              type="tel"
              inputMode="numeric"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="kh-input w-full"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">{tr("upiId")}</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="yourname@okaxis"
              className="kh-input w-full"
            />
          </div>

          {effectiveQrPreview && (
            <div className="kh-elevated rounded-xl p-3 flex items-center gap-3">
              <Image
                src={effectiveQrPreview}
                alt="UPI QR"
                width={80}
                height={80}
                unoptimized
                className="w-20 h-20 rounded-lg bg-white p-1"
              />
              <div className="text-xs space-y-1">
                <div className="font-bold">{tr("scanToPay")}</div>
                <div style={{ color: "var(--kh-text-secondary)" }}>{upiId}</div>
              </div>
            </div>
          )}

          <button type="submit" className="kh-btn-primary w-full">
            {tr("save")}
          </button>
        </form>
      </div>
    </div>
  );
}

function SettingsModal() {
  const {
    state,
    lang,
    setLanguage,
    setTheme,
    setDrawerPage,
    tr,
    updatePins,
    loadDemoData,
    exportBackupJson,
    importBackupJson,
    resetAllData,
    toast,
  } = useKitchen();

  const [newAppPin, setNewAppPin] = useState("");
  const [newAdminPin, setNewAdminPin] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSavePins = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newAppPin) || !/^\d{4}$/.test(newAdminPin)) {
      toast(tr("pinMustBe4Digits"), "error");
      return;
    }
    if (newAppPin === newAdminPin) {
      toast(tr("pinsMustDiffer"), "error");
      return;
    }
    updatePins(newAppPin, newAdminPin);
    setNewAppPin("");
    setNewAdminPin("");
    toast(tr("save") + "!", "success");
  };

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kitchen-hisaab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importBackupJson(String(reader.result));
        toast(tr("restoreSuccess"), "success");
      } catch (err) {
        toast(err instanceof Error ? err.message : "Invalid JSON", "error");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-5 space-y-5 border"
        style={{ background: "var(--kh-bg-card)", borderColor: "var(--kh-border)" }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Settings className="w-5 h-5" style={{ color: "var(--kh-accent)" }} />
            {tr("settings")}
          </h2>
          <button
            type="button"
            onClick={() => setDrawerPage("none")}
            className="w-9 h-9 rounded-xl kh-elevated flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Language */}
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--kh-text-secondary)" }}>
            {tr("language")}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={lang === "en" ? "kh-btn-primary" : "kh-btn-secondary"}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage("hi")}
              className={lang === "hi" ? "kh-btn-primary" : "kh-btn-secondary"}
            >
              हिंदी (Hindi)
            </button>
          </div>
        </div>

        {/* Themes */}
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wide flex items-center gap-1.5" style={{ color: "var(--kh-text-secondary)" }}>
            <Palette className="w-3.5 h-3.5" />
            {tr("theme")}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {THEMES.map((th) => {
              const selected = state.settings.theme === th.id;
              return (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => setTheme(th.id)}
                  className="kh-elevated rounded-xl px-3 py-2.5 flex items-center gap-2.5 text-left border-2 transition-all min-h-[46px]"
                  style={{
                    borderColor: selected ? "var(--kh-accent)" : "var(--kh-border)",
                  }}
                >
                  <span
                    className="w-5 h-5 rounded-full shrink-0 border border-white/40"
                    style={{ background: th.swatch }}
                  />
                  <span className="text-xs font-bold truncate">
                    {lang === "hi" ? th.labelHi : th.labelEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Security & PINs */}
        <form onSubmit={handleSavePins} className="kh-elevated rounded-xl p-3.5 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wide flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" style={{ color: "var(--kh-accent)" }} />
            {tr("security")}
          </div>
          <div className="text-xs flex items-center justify-between">
            <span style={{ color: "var(--kh-text-secondary)" }}>{tr("recoveryCode")}:</span>
            <span className="font-mono font-bold">{state.security.recoveryCode}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={newAppPin}
              onChange={(e) => setNewAppPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder={tr("appPin")}
              className="kh-input text-center"
            />
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={newAdminPin}
              onChange={(e) => setNewAdminPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder={tr("adminPin")}
              className="kh-input text-center"
            />
          </div>
          <button type="submit" className="kh-btn-secondary w-full text-xs">
            {tr("save")} PINs
          </button>
        </form>

        {/* Demo Data + Backup & Restore */}
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--kh-text-secondary)" }}>
            {tr("backupRestore")}
          </div>

          <button
            type="button"
            onClick={() => {
              loadDemoData();
              toast(tr("demoLoaded"), "success");
            }}
            className="kh-btn-secondary w-full"
          >
            <Sparkles className="w-4 h-4" style={{ color: "var(--kh-warning)" }} />
            {tr("loadDemoData")}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="kh-btn-secondary text-xs"
            >
              <Download className="w-4 h-4" />
              {tr("downloadBackup")}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="kh-btn-secondary text-xs"
            >
              <Upload className="w-4 h-4" />
              {tr("restoreBackup")}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleRestoreFile}
              className="hidden"
            />
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="kh-btn-secondary w-full text-xs"
              style={{ color: "var(--kh-danger)" }}
            >
              <RotateCcw className="w-4 h-4" />
              {tr("resetAllData")}
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="kh-btn-secondary flex-1 text-xs"
              >
                {tr("cancel")}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await resetAllData();
                  setConfirmReset(false);
                  setDrawerPage("none");
                }}
                className="kh-btn-primary flex-1 text-xs"
                style={{ background: "var(--kh-danger)", color: "#fff" }}
              >
                {tr("confirm")} {tr("resetAllData")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
