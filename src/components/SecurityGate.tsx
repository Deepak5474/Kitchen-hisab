"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Check, Copy, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { useKitchen } from "@/context/KitchenContext";
import { generateRecoveryCode } from "@/lib/format";
import { ChefLogo } from "@/components/ChefLogo";

export function SecurityGate() {
  const {
    state,
    lang,
    setLanguage,
    tr,
    setupSecurity,
    unlockWithPin,
    resetAppPinWithRecovery,
    toast,
  } = useKitchen();

  const isConfigured = state.security.isConfigured;

  // Setup states
  const [appPin, setAppPin] = useState("");
  const [adminPin, setAdminPin] = useState("");
  const [generatedCode] = useState(() => generateRecoveryCode());
  const [copied, setCopied] = useState(false);
  const [setupError, setSetupError] = useState("");

  // Unlock states
  const [loginPin, setLoginPin] = useState("");
  const [loginError, setLoginError] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryInput, setRecoveryInput] = useState("");
  const [newAppPin, setNewAppPin] = useState("");
  const [recoveryError, setRecoveryError] = useState("");

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast(generatedCode, "info");
    }
  };

  const handleSetupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError("");
    if (!/^\d{4}$/.test(appPin) || !/^\d{4}$/.test(adminPin)) {
      setSetupError(tr("pinMustBe4Digits"));
      return;
    }
    if (appPin === adminPin) {
      setSetupError(tr("pinsMustDiffer"));
      return;
    }
    setupSecurity(appPin, adminPin, generatedCode);
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    if (!unlockWithPin(loginPin)) {
      setLoginError(tr("wrongPin"));
      setLoginPin("");
    }
  };

  const handleRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError("");
    if (!/^\d{4}$/.test(newAppPin)) {
      setRecoveryError(tr("pinMustBe4Digits"));
      return;
    }
    if (!resetAppPinWithRecovery(recoveryInput, newAppPin)) {
      setRecoveryError(tr("invalidRecoveryCode"));
      return;
    }
    toast(tr("resetPinBtn"), "success");
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md kh-card p-6 space-y-5">
        {/* Top brand bar + language toggle */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ChefLogo className="w-11 h-11 shrink-0" />
            <div>
              <h1 className="font-extrabold text-lg leading-tight">{tr("appName")}</h1>
              <p className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
                {tr("tagline")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLanguage(lang === "en" ? "hi" : "en")}
            className="kh-btn-secondary text-xs px-3 min-h-[36px]"
          >
            {lang === "en" ? "हिंदी" : "English"}
          </button>
        </div>

        {/* Splash Thali & Tiffin Illustration */}
        <div className="flex flex-col items-center justify-center pt-1">
          <Image
            src="/illustrations/splash-thali.svg"
            alt="Kitchen Hisaab Thali"
            width={185}
            height={126}
            unoptimized
            className="w-44 h-auto"
          />
        </div>

        {!isConfigured ? (
          <form onSubmit={handleSetupSubmit} className="space-y-4">
            <div className="kh-elevated rounded-xl p-3.5 space-y-1">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <ShieldCheck className="w-4 h-4" style={{ color: "var(--kh-accent)" }} />
                <span>{tr("setupSecurityTitle")}</span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--kh-text-secondary)" }}>
                {tr("setupSecurityDesc")}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">{tr("appPin")}</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                pattern="\d{4}"
                value={appPin}
                onChange={(e) => setAppPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="••••"
                className="kh-input w-full text-center tracking-[0.5em] text-lg font-bold"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">{tr("adminPin")}</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                pattern="\d{4}"
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="••••"
                className="kh-input w-full text-center tracking-[0.5em] text-lg font-bold"
                required
              />
            </div>

            <div
              className="rounded-xl p-3.5 space-y-2 border"
              style={{
                background: "var(--kh-warning-soft)",
                borderColor: "var(--kh-warning)",
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">{tr("recoveryCode")}</span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg"
                  style={{ background: "var(--kh-bg-card)" }}
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? tr("copied") : tr("copyCode")}
                </button>
              </div>
              <div className="font-mono text-base font-bold tracking-wider text-center py-1">
                {generatedCode}
              </div>
              <p className="text-[11px]" style={{ color: "var(--kh-text-secondary)" }}>
                {tr("saveRecoveryWarning")}
              </p>
            </div>

            {setupError && (
              <p className="text-xs font-medium" style={{ color: "var(--kh-danger)" }}>
                {setupError}
              </p>
            )}

            <button type="submit" className="kh-btn-primary w-full text-base">
              {tr("saveSecuritySetup")}
            </button>
          </form>
        ) : !recoveryMode ? (
          <form onSubmit={handleUnlockSubmit} className="space-y-4">
            <div className="flex flex-col items-center text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 font-bold text-base">
                <Lock className="w-4 h-4" style={{ color: "var(--kh-accent)" }} />
                <span>{tr("enterAppPin")}</span>
              </div>
              {state.owner.businessName && (
                <p className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
                  {state.owner.businessName}
                </p>
              )}
            </div>

            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={loginPin}
              onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="••••"
              autoFocus
              className="kh-input w-full text-center tracking-[0.6em] text-2xl font-bold"
              required
            />

            {loginError && (
              <p className="text-xs text-center font-medium" style={{ color: "var(--kh-danger)" }}>
                {loginError}
              </p>
            )}

            <button type="submit" className="kh-btn-primary w-full text-base">
              {tr("unlockApp")}
            </button>

            <button
              type="button"
              onClick={() => setRecoveryMode(true)}
              className="w-full text-xs font-medium py-2 underline opacity-80 hover:opacity-100"
            >
              {tr("forgotPin")}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRecoverySubmit} className="space-y-4">
            <div className="flex items-center gap-2 font-bold text-base">
              <KeyRound className="w-5 h-5" style={{ color: "var(--kh-accent)" }} />
              <span>{tr("resetPinBtn")}</span>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">{tr("enterRecoveryCode")}</label>
              <input
                type="text"
                value={recoveryInput}
                onChange={(e) => setRecoveryInput(e.target.value.toUpperCase())}
                placeholder="KH-XXXX-XXXX"
                className="kh-input w-full font-mono uppercase"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">{tr("newAppPin")}</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={newAppPin}
                onChange={(e) => setNewAppPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="••••"
                className="kh-input w-full text-center tracking-[0.5em] text-lg font-bold"
                required
              />
            </div>

            {recoveryError && (
              <p className="text-xs font-medium" style={{ color: "var(--kh-danger)" }}>
                {recoveryError}
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRecoveryMode(false)}
                className="kh-btn-secondary flex-1"
              >
                {tr("back")}
              </button>
              <button type="submit" className="kh-btn-primary flex-1">
                {tr("resetPinBtn")}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function AdminPinModal() {
  const { adminPrompt, submitAdminPinModal, cancelAdminPinModal, tr } = useKitchen();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  if (!adminPrompt) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (submitAdminPinModal(pin)) {
      setPin("");
    } else {
      setError(tr("wrongPin"));
      setPin("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="kh-card w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: "var(--kh-warning-soft)", color: "var(--kh-warning)" }}
          >
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base">{tr("verifyAdminPin")}</h3>
            <p className="text-xs" style={{ color: "var(--kh-text-secondary)" }}>
              {adminPrompt.title || tr("backdatedPinRequired")}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="••••"
            autoFocus
            className="kh-input w-full text-center tracking-[0.6em] text-xl font-bold"
            required
          />
          {error && (
            <p className="text-xs text-center font-medium" style={{ color: "var(--kh-danger)" }}>
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setPin("");
                setError("");
                cancelAdminPinModal();
              }}
              className="kh-btn-secondary flex-1"
            >
              {tr("cancel")}
            </button>
            <button type="submit" className="kh-btn-primary flex-1">
              {tr("confirm")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
