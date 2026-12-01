import {
  Customer,
  KitchenHisaabState,
  MenuCategory,
  MenuItem,
} from "@/types/kitchen";
import { DEFAULT_CATEGORIES } from "@/lib/storage/adapter";

export function buildDemoPayload(existing: KitchenHisaabState): KitchenHisaabState {
  const now = new Date().toISOString();

  const categories: MenuCategory[] = [...DEFAULT_CATEGORIES];

  const demoItems: MenuItem[] = [
    {
      id: "demo_item_1",
      name: "Jeera Rice",
      categoryId: "cat_rice",
      isVeg: true,
      fullPrice: 80,
      halfPrice: 50,
      available: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "demo_item_2",
      name: "Dal Khichdi",
      categoryId: "cat_rice",
      isVeg: true,
      fullPrice: 100,
      halfPrice: 60,
      available: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "demo_item_3",
      name: "Tawa Roti",
      categoryId: "cat_roti",
      isVeg: true,
      fullPrice: 12,
      halfPrice: null,
      available: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "demo_item_4",
      name: "Butter Naan",
      categoryId: "cat_roti",
      isVeg: true,
      fullPrice: 35,
      halfPrice: null,
      available: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "demo_item_5",
      name: "Dal Tadka",
      categoryId: "cat_sabzi",
      isVeg: true,
      fullPrice: 110,
      halfPrice: 65,
      available: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "demo_item_6",
      name: "Paneer Butter Masala",
      categoryId: "cat_sabzi",
      isVeg: true,
      fullPrice: 180,
      halfPrice: 100,
      available: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "demo_item_7",
      name: "Aloo Gobhi",
      categoryId: "cat_sabzi",
      isVeg: true,
      fullPrice: 100,
      halfPrice: 60,
      available: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "demo_item_8",
      name: "Chicken Curry",
      categoryId: "cat_nonveg",
      isVeg: false,
      fullPrice: 220,
      halfPrice: 130,
      available: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "demo_item_9",
      name: "Egg Bhurji",
      categoryId: "cat_nonveg",
      isVeg: false,
      fullPrice: 90,
      halfPrice: 55,
      available: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "demo_item_10",
      name: "Poha Plate",
      categoryId: "cat_snacks",
      isVeg: true,
      fullPrice: 40,
      halfPrice: 25,
      available: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const demoCustomers: Customer[] = [
    {
      id: "demo_cust_1",
      name: "Rahul Sharma",
      mobile: "9876543210",
      openingBalance: 450,
      active: true,
      createdAt: now,
    },
    {
      id: "demo_cust_2",
      name: "Vikram Verma",
      mobile: "9811223344",
      openingBalance: 0,
      active: true,
      createdAt: now,
    },
    {
      id: "demo_cust_3",
      name: "Anjali Gupta",
      mobile: "9822334455",
      openingBalance: 200,
      active: true,
      createdAt: now,
    },
  ];

  // Merge without duplicating IDs if clicked multiple times
  const catMap = new Map(existing.categories.map((c) => [c.id, c]));
  categories.forEach((c) => {
    if (!catMap.has(c.id)) catMap.set(c.id, c);
  });

  const itemMap = new Map(existing.menuItems.map((i) => [i.id, i]));
  demoItems.forEach((i) => {
    if (!itemMap.has(i.id)) itemMap.set(i.id, i);
  });

  const custMap = new Map(existing.customers.map((c) => [c.id, c]));
  demoCustomers.forEach((c) => {
    if (!custMap.has(c.id)) custMap.set(c.id, c);
  });

  return {
    ...existing,
    categories: Array.from(catMap.values()).sort((a, b) => a.sortOrder - b.sortOrder),
    menuItems: Array.from(itemMap.values()),
    customers: Array.from(custMap.values()),
    owner: {
      ...existing.owner,
      name: existing.owner.name || "Ramesh Yadav",
      businessName:
        existing.owner.businessName === "Kitchen Hisaab" || !existing.owner.businessName
          ? "Maa Annapurna Kitchen"
          : existing.owner.businessName,
      mobile: existing.owner.mobile || "9898989898",
      upiId: existing.owner.upiId || "kitchenhisaab@upi",
    },
    updatedAt: now,
  };
}
