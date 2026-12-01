import {
  Customer,
  Expense,
  ExpenseCategory,
  MealType,
  MenuCategory,
  OrderEntry,
  Payment,
} from "@/types/kitchen";

export interface CustomerMonthlyBill {
  customer: Customer;
  month: string; // YYYY-MM
  previousBalance: number;
  entries: OrderEntry[];
  monthTotal: number;
  payments: Payment[];
  paymentsTotal: number;
  finalDue: number;
}

export interface DueItem {
  customer: Customer;
  totalBilled: number;
  totalPaid: number;
  pendingDue: number;
}

export interface KitchenPrepRow {
  itemId: string;
  itemName: string;
  categoryName: string;
  isVeg: boolean;
  fullCount: number;
  halfCount: number;
  customerCount: number;
}

export interface MonthlyReportSummary {
  month: string;
  todayDate: string;
  todaySale: number;
  monthSale: number;
  mealBreakdown: Record<MealType, number>;
  topItems: Array<{
    itemId: string;
    itemName: string;
    isVeg: boolean;
    fullQty: number;
    halfQty: number;
    totalQty: number;
    revenue: number;
  }>;
  expensesTotal: number;
  expenseByCategory: Record<ExpenseCategory, number>;
  monthProfit: number;
}

export function getCustomerTotalPending(
  customer: Customer,
  entries: OrderEntry[],
  payments: Payment[]
): DueItem {
  let billed = 0;
  for (const e of entries) {
    if (e.customerId === customer.id) billed += e.totalAmount;
  }
  let paid = 0;
  for (const p of payments) {
    if (p.customerId === customer.id) paid += p.amount;
  }
  const pendingDue = customer.openingBalance + billed - paid;
  return {
    customer,
    totalBilled: customer.openingBalance + billed,
    totalPaid: paid,
    pendingDue,
  };
}

export function getDueList(
  customers: Customer[],
  entries: OrderEntry[],
  payments: Payment[]
): DueItem[] {
  return customers
    .map((c) => getCustomerTotalPending(c, entries, payments))
    .filter((d) => d.pendingDue > 0)
    .sort((a, b) => b.pendingDue - a.pendingDue);
}

export function getCustomerMonthlyBill(
  customer: Customer,
  month: string,
  entries: OrderEntry[],
  payments: Payment[]
): CustomerMonthlyBill {
  const monthStart = `${month}-01`;

  let priorEntries = 0;
  const monthEntries: OrderEntry[] = [];
  for (const e of entries) {
    if (e.customerId !== customer.id) continue;
    if (e.date < monthStart) {
      priorEntries += e.totalAmount;
    } else if (e.date.startsWith(month)) {
      monthEntries.push(e);
    }
  }

  let priorPayments = 0;
  const monthPayments: Payment[] = [];
  for (const p of payments) {
    if (p.customerId !== customer.id) continue;
    if (p.date < monthStart) {
      priorPayments += p.amount;
    } else if (p.date.startsWith(month)) {
      monthPayments.push(p);
    }
  }

  const mealRank: Record<MealType, number> = {
    breakfast: 1,
    lunch: 2,
    dinner: 3,
  };

  monthEntries.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return mealRank[a.meal] - mealRank[b.meal];
  });

  monthPayments.sort((a, b) => a.date.localeCompare(b.date));

  const previousBalance = customer.openingBalance + priorEntries - priorPayments;
  const monthTotal = monthEntries.reduce((sum, e) => sum + e.totalAmount, 0);
  const paymentsTotal = monthPayments.reduce((sum, p) => sum + p.amount, 0);
  const finalDue = previousBalance + monthTotal - paymentsTotal;

  return {
    customer,
    month,
    previousBalance,
    entries: monthEntries,
    monthTotal,
    payments: monthPayments,
    paymentsTotal,
    finalDue,
  };
}

export function getKitchenPrepSummary(
  date: string,
  meal: MealType,
  entries: OrderEntry[],
  categories: MenuCategory[]
): {
  rows: KitchenPrepRow[];
  totalEntries: number;
  totalFullPlates: number;
  totalHalfPlates: number;
} {
  const matching = entries.filter((e) => e.date === date && e.meal === meal);
  const map = new Map<
    string,
    {
      itemId: string;
      itemName: string;
      categoryName: string;
      isVeg: boolean;
      fullCount: number;
      halfCount: number;
      customers: Set<string>;
    }
  >();

  let totalFullPlates = 0;
  let totalHalfPlates = 0;

  for (const entry of matching) {
    for (const item of entry.items) {
      const existing = map.get(item.itemId) ?? {
        itemId: item.itemId,
        itemName: item.itemName,
        categoryName: item.categoryName,
        isVeg: item.isVeg,
        fullCount: 0,
        halfCount: 0,
        customers: new Set<string>(),
      };

      if (item.plateType === "full") {
        existing.fullCount += item.qty;
        totalFullPlates += item.qty;
      } else {
        existing.halfCount += item.qty;
        totalHalfPlates += item.qty;
      }
      existing.customers.add(entry.customerId);
      map.set(item.itemId, existing);
    }
  }

  const catOrder = new Map(categories.map((c) => [c.name.toLowerCase(), c.sortOrder]));

  const rows: KitchenPrepRow[] = Array.from(map.values())
    .map((r) => ({
      itemId: r.itemId,
      itemName: r.itemName,
      categoryName: r.categoryName,
      isVeg: r.isVeg,
      fullCount: r.fullCount,
      halfCount: r.halfCount,
      customerCount: r.customers.size,
    }))
    .sort((a, b) => {
      const ca = catOrder.get(a.categoryName.toLowerCase()) ?? 99;
      const cb = catOrder.get(b.categoryName.toLowerCase()) ?? 99;
      if (ca !== cb) return ca - cb;
      return b.fullCount + b.halfCount - (a.fullCount + a.halfCount);
    });

  return {
    rows,
    totalEntries: matching.length,
    totalFullPlates,
    totalHalfPlates,
  };
}

export function getMonthlyReport(
  month: string,
  todayDate: string,
  entries: OrderEntry[],
  expenses: Expense[]
): MonthlyReportSummary {
  let todaySale = 0;
  let monthSale = 0;
  const mealBreakdown: Record<MealType, number> = {
    breakfast: 0,
    lunch: 0,
    dinner: 0,
  };

  const itemMap = new Map<
    string,
    {
      itemId: string;
      itemName: string;
      isVeg: boolean;
      fullQty: number;
      halfQty: number;
      totalQty: number;
      revenue: number;
    }
  >();

  for (const e of entries) {
    if (e.date === todayDate) {
      todaySale += e.totalAmount;
    }
    if (!e.date.startsWith(month)) continue;

    monthSale += e.totalAmount;
    mealBreakdown[e.meal] += e.totalAmount;

    for (const item of e.items) {
      const cur = itemMap.get(item.itemId) ?? {
        itemId: item.itemId,
        itemName: item.itemName,
        isVeg: item.isVeg,
        fullQty: 0,
        halfQty: 0,
        totalQty: 0,
        revenue: 0,
      };
      if (item.plateType === "full") cur.fullQty += item.qty;
      else cur.halfQty += item.qty;
      cur.totalQty += item.qty;
      cur.revenue += item.amount;
      itemMap.set(item.itemId, cur);
    }
  }

  const topItems = Array.from(itemMap.values()).sort((a, b) => b.revenue - a.revenue);

  const expenseByCategory: Record<ExpenseCategory, number> = {
    sabzi: 0,
    gas: 0,
    staff: 0,
    rent: 0,
    other: 0,
  };
  let expensesTotal = 0;
  for (const exp of expenses) {
    if (!exp.date.startsWith(month)) continue;
    expensesTotal += exp.amount;
    expenseByCategory[exp.category] += exp.amount;
  }

  return {
    month,
    todayDate,
    todaySale,
    monthSale,
    mealBreakdown,
    topItems,
    expensesTotal,
    expenseByCategory,
    monthProfit: monthSale - expensesTotal,
  };
}
