"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Customer,
  Expense,
  KitchenHisaabState,
  Language,
  MenuCategory,
  MenuItem,
  OrderEntry,
  OwnerProfile,
  Payment,
  SecuritySettings,
  TabId,
  ThemeId,
} from "@/types/kitchen";
import { createInitialState, defaultDataAdapter } from "@/lib/storage/adapter";
import { buildDemoPayload } from "@/lib/demo-data";
import { t, TranslationKey } from "@/lib/i18n";
import { generateRecoveryCode, hashPin, uid } from "@/lib/format";

export type DrawerPage = "none" | "settings" | "owner";

interface ToastMessage {
  id: string;
  text: string;
  kind: "success" | "error" | "info";
}

interface AdminPinPromptState {
  title?: string;
  resolve: (ok: boolean) => void;
}

interface KitchenContextValue {
  state: KitchenHisaabState;
  loaded: boolean;
  unlocked: boolean;
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  drawerPage: DrawerPage;
  setDrawerPage: (page: DrawerPage) => void;
  lang: Language;
  tr: (key: TranslationKey) => string;
  toast: (text: string, kind?: "success" | "error" | "info") => void;
  toasts: ToastMessage[];
  // Security
  setupSecurity: (appPin: string, adminPin: string, recoveryCode?: string) => string;
  unlockWithPin: (pin: string) => boolean;
  resetAppPinWithRecovery: (code: string, newPin: string) => boolean;
  lockApp: () => void;
  updatePins: (appPin: string, adminPin: string) => void;
  requestAdminPin: (reason?: string) => Promise<boolean>;
  // Menu
  saveCategory: (cat: { id?: string; name: string }) => void;
  deleteCategory: (id: string) => void;
  saveMenuItem: (item: Omit<MenuItem, "id" | "createdAt" | "updatedAt"> & { id?: string }) => void;
  deleteMenuItem: (id: string) => void;
  toggleMenuItemAvailability: (id: string) => void;
  // Customers
  saveCustomer: (cust: Omit<Customer, "id" | "createdAt"> & { id?: string }) => Customer;
  deleteCustomer: (id: string) => void;
  toggleCustomerActive: (id: string) => void;
  // Entries
  saveEntry: (entry: Omit<OrderEntry, "id" | "createdAt" | "updatedAt"> & { id?: string }) => OrderEntry;
  deleteEntry: (id: string) => void;
  // Payments & Expenses
  addPayment: (payment: Omit<Payment, "id" | "createdAt">) => Payment;
  deletePayment: (id: string) => void;
  addExpense: (expense: Omit<Expense, "id" | "createdAt">) => Expense;
  deleteExpense: (id: string) => void;
  // Owner & Settings
  updateOwner: (owner: OwnerProfile) => void;
  setLanguage: (lang: Language) => void;
  setTheme: (theme: ThemeId) => void;
  loadDemoData: () => void;
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => void;
  resetAllData: () => Promise<void>;
  // Admin PIN modal state
  adminPrompt: AdminPinPromptState | null;
  submitAdminPinModal: (pin: string) => boolean;
  cancelAdminPinModal: () => void;
}

const KitchenContext = createContext<KitchenContextValue | null>(null);

export function KitchenProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<KitchenHisaabState>(() => createInitialState());
  const [loaded, setLoaded] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("entry");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerPage, setDrawerPage] = useState<DrawerPage>("none");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [adminPrompt, setAdminPrompt] = useState<AdminPinPromptState | null>(null);

  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Load initial state from localStorage adapter
  useEffect(() => {
    let active = true;
    defaultDataAdapter.loadState().then((loadedState) => {
      if (!active) return;
      setState(loadedState);
      setLoaded(true);
      setUnlocked(false);
    });
    return () => {
      active = false;
    };
  }, []);

  // Apply theme attribute to <html>
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", state.settings.theme);
      document.documentElement.lang = state.settings.language;
    }
  }, [state.settings.theme, state.settings.language]);

  // Register PWA service worker
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  const persist = useCallback((updater: (prev: KitchenHisaabState) => KitchenHisaabState) => {
    setState((prev) => {
      const next = updater(prev);
      const stamped: KitchenHisaabState = {
        ...next,
        updatedAt: new Date().toISOString(),
      };
      void defaultDataAdapter.saveState(stamped);
      return stamped;
    });
  }, []);

  const toast = useCallback((text: string, kind: "success" | "error" | "info" = "success") => {
    const id = uid("toast");
    setToasts((prev) => [...prev, { id, text, kind }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 2800);
  }, []);

  const lang = state.settings.language;
  const tr = useCallback((key: TranslationKey) => t(lang, key), [lang]);

  // Security
  const setupSecurity = useCallback(
    (appPin: string, adminPin: string, existingCode?: string) => {
      const code = existingCode || generateRecoveryCode();
      const security: SecuritySettings = {
        isConfigured: true,
        appPinHash: hashPin(appPin),
        adminPinHash: hashPin(adminPin),
        recoveryCode: code.toUpperCase().trim(),
      };
      persist((prev) => ({ ...prev, security }));
      setUnlocked(true);
      return code;
    },
    [persist]
  );

  const unlockWithPin = useCallback((pin: string) => {
    const ok = hashPin(pin) === stateRef.current.security.appPinHash;
    if (ok) setUnlocked(true);
    return ok;
  }, []);

  const resetAppPinWithRecovery = useCallback(
    (code: string, newPin: string) => {
      const normalized = code.toUpperCase().trim();
      if (!normalized || normalized !== stateRef.current.security.recoveryCode) {
        return false;
      }
      persist((prev) => ({
        ...prev,
        security: {
          ...prev.security,
          appPinHash: hashPin(newPin),
        },
      }));
      setUnlocked(true);
      return true;
    },
    [persist]
  );

  const lockApp = useCallback(() => {
    setUnlocked(false);
    setDrawerOpen(false);
    setDrawerPage("none");
  }, []);

  const updatePins = useCallback(
    (appPin: string, adminPin: string) => {
      persist((prev) => ({
        ...prev,
        security: {
          ...prev.security,
          isConfigured: true,
          appPinHash: hashPin(appPin),
          adminPinHash: hashPin(adminPin),
          recoveryCode: prev.security.recoveryCode || generateRecoveryCode(),
        },
      }));
    },
    [persist]
  );

  const requestAdminPin = useCallback((title?: string) => {
    return new Promise<boolean>((resolve) => {
      setAdminPrompt({ title, resolve });
    });
  }, []);

  const submitAdminPinModal = useCallback(
    (pin: string) => {
      const ok = hashPin(pin) === stateRef.current.security.adminPinHash;
      if (ok && adminPrompt) {
        adminPrompt.resolve(true);
        setAdminPrompt(null);
      }
      return ok;
    },
    [adminPrompt]
  );

  const cancelAdminPinModal = useCallback(() => {
    if (adminPrompt) {
      adminPrompt.resolve(false);
      setAdminPrompt(null);
    }
  }, [adminPrompt]);

  // Menu
  const saveCategory = useCallback(
    (cat: { id?: string; name: string }) => {
      const trimmed = cat.name.trim();
      if (!trimmed) return;
      persist((prev) => {
        if (cat.id) {
          return {
            ...prev,
            categories: prev.categories.map((c) =>
              c.id === cat.id ? { ...c, name: trimmed } : c
            ),
          };
        }
        const nextOrder =
          prev.categories.reduce((max, c) => Math.max(max, c.sortOrder), 0) + 1;
        const created: MenuCategory = {
          id: uid("cat"),
          name: trimmed,
          sortOrder: nextOrder,
        };
        return { ...prev, categories: [...prev.categories, created] };
      });
    },
    [persist]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
      }));
    },
    [persist]
  );

  const saveMenuItem = useCallback(
    (item: Omit<MenuItem, "id" | "createdAt" | "updatedAt"> & { id?: string }) => {
      const now = new Date().toISOString();
      persist((prev) => {
        if (item.id) {
          return {
            ...prev,
            menuItems: prev.menuItems.map((m) =>
              m.id === item.id
                ? {
                    ...m,
                    name: item.name.trim(),
                    categoryId: item.categoryId,
                    isVeg: item.isVeg,
                    fullPrice: item.fullPrice,
                    halfPrice: item.halfPrice,
                    available: item.available,
                    updatedAt: now,
                  }
                : m
            ),
          };
        }
        const created: MenuItem = {
          id: uid("item"),
          name: item.name.trim(),
          categoryId: item.categoryId,
          isVeg: item.isVeg,
          fullPrice: item.fullPrice,
          halfPrice: item.halfPrice,
          available: item.available,
          createdAt: now,
          updatedAt: now,
        };
        return { ...prev, menuItems: [...prev.menuItems, created] };
      });
    },
    [persist]
  );

  const deleteMenuItem = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        menuItems: prev.menuItems.filter((m) => m.id !== id),
      }));
    },
    [persist]
  );

  const toggleMenuItemAvailability = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      persist((prev) => ({
        ...prev,
        menuItems: prev.menuItems.map((m) =>
          m.id === id ? { ...m, available: !m.available, updatedAt: now } : m
        ),
      }));
    },
    [persist]
  );

  // Customers
  const saveCustomer = useCallback(
    (cust: Omit<Customer, "id" | "createdAt"> & { id?: string }): Customer => {
      const created: Customer = {
        id: cust.id || uid("cust"),
        name: cust.name.trim(),
        mobile: cust.mobile.trim(),
        openingBalance: Number(cust.openingBalance) || 0,
        active: cust.active,
        createdAt: new Date().toISOString(),
      };
      persist((prev) => {
        if (cust.id) {
          return {
            ...prev,
            customers: prev.customers.map((c) =>
              c.id === cust.id
                ? {
                    ...c,
                    name: created.name,
                    mobile: created.mobile,
                    openingBalance: created.openingBalance,
                    active: created.active,
                  }
                : c
            ),
          };
        }
        return { ...prev, customers: [...prev.customers, created] };
      });
      return created;
    },
    [persist]
  );

  const deleteCustomer = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
      }));
    },
    [persist]
  );

  const toggleCustomerActive = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === id ? { ...c, active: !c.active } : c
        ),
      }));
    },
    [persist]
  );

  // Entries
  const saveEntry = useCallback(
    (entry: Omit<OrderEntry, "id" | "createdAt" | "updatedAt"> & { id?: string }): OrderEntry => {
      const now = new Date().toISOString();
      const totalAmount = entry.items.reduce((sum, i) => sum + i.amount, 0);
      const record: OrderEntry = {
        ...entry,
        id: entry.id || uid("ent"),
        totalAmount,
        createdAt: now,
        updatedAt: now,
      };
      persist((prev) => {
        if (entry.id) {
          return {
            ...prev,
            entries: prev.entries.map((e) =>
              e.id === entry.id
                ? {
                    ...e,
                    date: entry.date,
                    meal: entry.meal,
                    customerId: entry.customerId,
                    items: entry.items,
                    totalAmount,
                    note: entry.note,
                    updatedAt: now,
                  }
                : e
            ),
          };
        }
        return { ...prev, entries: [record, ...prev.entries] };
      });
      return record;
    },
    [persist]
  );

  const deleteEntry = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        entries: prev.entries.filter((e) => e.id !== id),
      }));
    },
    [persist]
  );

  // Payments & Expenses
  const addPayment = useCallback(
    (payment: Omit<Payment, "id" | "createdAt">): Payment => {
      const record: Payment = {
        ...payment,
        id: uid("pay"),
        createdAt: new Date().toISOString(),
      };
      persist((prev) => ({
        ...prev,
        payments: [record, ...prev.payments],
      }));
      return record;
    },
    [persist]
  );

  const deletePayment = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        payments: prev.payments.filter((p) => p.id !== id),
      }));
    },
    [persist]
  );

  const addExpense = useCallback(
    (expense: Omit<Expense, "id" | "createdAt">): Expense => {
      const record: Expense = {
        ...expense,
        id: uid("exp"),
        createdAt: new Date().toISOString(),
      };
      persist((prev) => ({
        ...prev,
        expenses: [record, ...prev.expenses],
      }));
      return record;
    },
    [persist]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
      }));
    },
    [persist]
  );

  // Owner & Settings
  const updateOwner = useCallback(
    (owner: OwnerProfile) => {
      persist((prev) => ({ ...prev, owner }));
    },
    [persist]
  );

  const setLanguage = useCallback(
    (language: Language) => {
      persist((prev) => ({ ...prev, settings: { ...prev.settings, language } }));
    },
    [persist]
  );

  const setTheme = useCallback(
    (theme: ThemeId) => {
      persist((prev) => ({ ...prev, settings: { ...prev.settings, theme } }));
    },
    [persist]
  );

  const loadDemoData = useCallback(() => {
    persist((prev) => buildDemoPayload(prev));
  }, [persist]);

  const exportBackupJson = useCallback(() => {
    return defaultDataAdapter.exportJson(stateRef.current);
  }, []);

  const importBackupJson = useCallback((raw: string) => {
    const parsed = defaultDataAdapter.parseAndValidateJson(raw);
    setState(parsed);
    void defaultDataAdapter.saveState(parsed);
  }, []);

  const resetAllData = useCallback(async () => {
    const fresh = await defaultDataAdapter.clearState();
    setState(fresh);
    setUnlocked(false);
  }, []);

  const value = useMemo<KitchenContextValue>(
    () => ({
      state,
      loaded,
      unlocked,
      activeTab,
      setActiveTab,
      drawerOpen,
      setDrawerOpen,
      drawerPage,
      setDrawerPage,
      lang,
      tr,
      toast,
      toasts,
      setupSecurity,
      unlockWithPin,
      resetAppPinWithRecovery,
      lockApp,
      updatePins,
      requestAdminPin,
      saveCategory,
      deleteCategory,
      saveMenuItem,
      deleteMenuItem,
      toggleMenuItemAvailability,
      saveCustomer,
      deleteCustomer,
      toggleCustomerActive,
      saveEntry,
      deleteEntry,
      addPayment,
      deletePayment,
      addExpense,
      deleteExpense,
      updateOwner,
      setLanguage,
      setTheme,
      loadDemoData,
      exportBackupJson,
      importBackupJson,
      resetAllData,
      adminPrompt,
      submitAdminPinModal,
      cancelAdminPinModal,
    }),
    [
      state,
      loaded,
      unlocked,
      activeTab,
      drawerOpen,
      drawerPage,
      lang,
      tr,
      toast,
      toasts,
      setupSecurity,
      unlockWithPin,
      resetAppPinWithRecovery,
      lockApp,
      updatePins,
      requestAdminPin,
      saveCategory,
      deleteCategory,
      saveMenuItem,
      deleteMenuItem,
      toggleMenuItemAvailability,
      saveCustomer,
      deleteCustomer,
      toggleCustomerActive,
      saveEntry,
      deleteEntry,
      addPayment,
      deletePayment,
      addExpense,
      deleteExpense,
      updateOwner,
      setLanguage,
      setTheme,
      loadDemoData,
      exportBackupJson,
      importBackupJson,
      resetAllData,
      adminPrompt,
      submitAdminPinModal,
      cancelAdminPinModal,
    ]
  );

  return <KitchenContext.Provider value={value}>{children}</KitchenContext.Provider>;
}

export function useKitchen() {
  const ctx = useContext(KitchenContext);
  if (!ctx) throw new Error("useKitchen must be used inside KitchenProvider");
  return ctx;
}
