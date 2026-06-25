"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "@/lib/api";
import Sidebar from "@/components/Sidebar";
import SessionBadge from "@/components/SessionBadge";
import Toggles from "@/components/Toggles";
import { useApp } from "@/lib/providers";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { t } = useApp();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
    } else {
      setReady(true);
    }
  }, [router]);

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center text-muted">
        {t("loading")}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6">
        <header className="mb-6 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">{t("app.title")}</h2>
            <p className="text-sm text-muted">{t("app.subtitle")}</p>
          </div>
          <div className="flex items-center gap-3">
            <SessionBadge />
            <Toggles />
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
