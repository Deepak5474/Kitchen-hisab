"use client";

import React, { Suspense } from "react";
import { KitchenProvider, useKitchen } from "@/context/KitchenContext";
import { AdminPinModal, SecurityGate } from "@/components/SecurityGate";
import { AppShell } from "@/components/AppShell";
import { EntryView } from "@/components/EntryView";
import { CustomersView } from "@/components/CustomersView";
import { BillsView } from "@/components/BillsView";
import { ReportsView } from "@/components/ReportsView";
import { MenuView } from "@/components/MenuView";
import { ChefLogo } from "@/components/ChefLogo";

function KitchenAppRoot() {
  const { loaded, unlocked, activeTab } = useKitchen();

  if (!loaded) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center gap-3 p-6">
        <ChefLogo className="w-16 h-16" />
        <div className="text-base font-extrabold tracking-tight">Kitchen Hisaab</div>
      </div>
    );
  }

  if (!unlocked) {
    return <SecurityGate />;
  }

  return (
    <>
      <AppShell>
        {activeTab === "entry" && <EntryView />}
        {activeTab === "customers" && <CustomersView />}
        {activeTab === "bills" && <BillsView />}
        {activeTab === "reports" && <ReportsView />}
        {activeTab === "menu" && <MenuView />}
      </AppShell>
      <AdminPinModal />
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full flex items-center justify-center text-sm font-semibold opacity-75">
          Kitchen Hisaab...
        </div>
      }
    >
      <KitchenProvider>
        <KitchenAppRoot />
      </KitchenProvider>
    </Suspense>
  );
}
