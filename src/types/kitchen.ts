export type Language = "en" | "hi";

export type ThemeId =
  | "masala"
  | "haldi"
  | "pudina"
  | "tandoor-dark"
  | "dark-green"
  | "light"
  | "royal-blue"
  | "kesariya"
  | "ios-glass";

export type MealType = "breakfast" | "lunch" | "dinner";

export type PlateType = "full" | "half";

export type PaymentMode = "cash" | "upi";

export type ExpenseCategory = "sabzi" | "gas" | "staff" | "rent" | "other";

export type TabId = "entry" | "customers" | "bills" | "reports" | "menu";

export interface MenuCategory {
  id: string;
  name: string;
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  name: string;
  categoryId: string;
  isVeg: boolean;
  fullPrice: number;
  halfPrice: number | null;
  available: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  openingBalance: number;
  active: boolean;
  createdAt: string;
}

export interface OrderEntryItem {
  itemId: string;
  itemName: string;
  categoryName: string;
  isVeg: boolean;
  plateType: PlateType;
  qty: number;
  rate: number; // Snapshot of rate at the time of entry
  amount: number; // qty * rate
}

export interface OrderEntry {
  id: string;
  date: string; // YYYY-MM-DD
  meal: MealType;
  customerId: string;
  items: OrderEntryItem[];
  totalAmount: number;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  customerId: string;
  date: string; // YYYY-MM-DD
  amount: number;
  mode: PaymentMode;
  note?: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
  amount: number;
  note?: string;
  createdAt: string;
}

export interface OwnerProfile {
  name: string;
  businessName: string;
  mobile: string;
  photo: string | null; // Base64 data URL
  upiId: string;
}

export interface SecuritySettings {
  isConfigured: boolean;
  appPinHash: string;
  adminPinHash: string;
  recoveryCode: string;
}

export interface AppSettings {
  language: Language;
  theme: ThemeId;
}

export interface KitchenHisaabState {
  version: number;
  categories: MenuCategory[];
  menuItems: MenuItem[];
  customers: Customer[];
  entries: OrderEntry[];
  payments: Payment[];
  expenses: Expense[];
  owner: OwnerProfile;
  security: SecuritySettings;
  settings: AppSettings;
  updatedAt: string;
}
