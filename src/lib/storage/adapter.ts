import { Customer, KitchenHisaabState, MenuCategory } from "@/types/kitchen";

export const STORAGE_KEY = "kitchen_hisaab_db_v1";

export const DEFAULT_CATEGORIES: MenuCategory[] = [
  { id: "cat_rice", name: "Rice", sortOrder: 1 },
  { id: "cat_roti", name: "Roti", sortOrder: 2 },
  { id: "cat_sabzi", name: "Sabzi", sortOrder: 3 },
  { id: "cat_nonveg", name: "Non-Veg", sortOrder: 4 },
  { id: "cat_snacks", name: "Snacks", sortOrder: 5 },
];

export function createInitialState(): KitchenHisaabState {
  return {
    version: 1,
    categories: [...DEFAULT_CATEGORIES],
    menuItems: [],
    customers: [],
    entries: [],
    payments: [],
    expenses: [],
    owner: {
      name: "",
      businessName: "Kitchen Hisaab",
      mobile: "",
      photo: null,
      upiId: "",
    },
    security: {
      isConfigured: false,
      appPinHash: "",
      adminPinHash: "",
      recoveryCode: "",
    },
    settings: {
      language: "en",
      theme: "masala",
    },
    updatedAt: "",
  };
}

/**
 * Clean repository interface designed so a Supabase cloud-sync adapter
 * can replace or wrap LocalStorageDataAdapter without changing UI components.
 */
export interface KitchenDataAdapter {
  readonly kind: "local" | "supabase";
  loadState(): Promise<KitchenHisaabState>;
  saveState(state: KitchenHisaabState): Promise<void>;
  exportJson(state: KitchenHisaabState): string;
  parseAndValidateJson(raw: string): KitchenHisaabState;
  clearState(): Promise<KitchenHisaabState>;
}

/**
 * Normalizes persisted data while safely ignoring legacy fields (such as old
 * `agencies` arrays or `agencyId` properties on customers) so existing user
 * data continues to load without losing customers or entries.
 */
function normalizeCustomer(raw: Record<string, unknown>): Customer {
  return {
    id: String(raw.id || ""),
    name: String(raw.name || ""),
    mobile: String(raw.mobile || ""),
    openingBalance: Number(raw.openingBalance) || 0,
    active: typeof raw.active === "boolean" ? raw.active : true,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : "",
  };
}

function normalizeState(
  raw: Partial<KitchenHisaabState> & Record<string, unknown>
): KitchenHisaabState {
  const base = createInitialState();
  const rawCustomers: unknown[] = Array.isArray(raw.customers) ? raw.customers : [];
  return {
    version: typeof raw.version === "number" ? raw.version : base.version,
    categories:
      Array.isArray(raw.categories) && raw.categories.length > 0
        ? raw.categories
        : base.categories,
    menuItems: Array.isArray(raw.menuItems) ? raw.menuItems : [],
    customers: rawCustomers
      .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === "object"))
      .map(normalizeCustomer),
    entries: Array.isArray(raw.entries) ? raw.entries : [],
    payments: Array.isArray(raw.payments) ? raw.payments : [],
    expenses: Array.isArray(raw.expenses) ? raw.expenses : [],
    owner: { ...base.owner, ...(raw.owner ?? {}) },
    security: { ...base.security, ...(raw.security ?? {}) },
    settings: { ...base.settings, ...(raw.settings ?? {}) },
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : "",
  };
}

export class LocalStorageDataAdapter implements KitchenDataAdapter {
  readonly kind = "local" as const;

  async loadState(): Promise<KitchenHisaabState> {
    if (typeof window === "undefined") return createInitialState();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw) as Partial<KitchenHisaabState> & Record<string, unknown>;
      return normalizeState(parsed);
    } catch {
      return createInitialState();
    }
  }

  async saveState(state: KitchenHisaabState): Promise<void> {
    if (typeof window === "undefined") return;
    const stamped: KitchenHisaabState = {
      ...state,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
  }

  exportJson(state: KitchenHisaabState): string {
    return JSON.stringify(state, null, 2);
  }

  parseAndValidateJson(raw: string): KitchenHisaabState {
    const parsed = JSON.parse(raw) as Partial<KitchenHisaabState> & Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") {
      throw new Error("Invalid backup file format");
    }
    if (!Array.isArray(parsed.menuItems) || !Array.isArray(parsed.customers)) {
      throw new Error("Backup missing required Kitchen Hisaab collections");
    }
    return normalizeState(parsed);
  }

  async clearState(): Promise<KitchenHisaabState> {
    const fresh = createInitialState();
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    }
    return fresh;
  }
}

export const defaultDataAdapter: KitchenDataAdapter = new LocalStorageDataAdapter();
