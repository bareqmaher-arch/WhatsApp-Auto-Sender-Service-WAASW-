"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearToken } from "@/lib/api";
import { useApp } from "@/lib/providers";

const nav = [
  { href: "/dashboard", key: "nav.home", icon: "🏠" },
  { href: "/link", key: "nav.link", icon: "🔗" },
  { href: "/contacts", key: "nav.contacts", icon: "👥" },
  { href: "/chats", key: "nav.chats", icon: "💬" },
  { href: "/compose", key: "nav.compose", icon: "✉️" },
  { href: "/audiences", key: "nav.audiences", icon: "📋" },
  { href: "/logs", key: "nav.logs", icon: "🗂️" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useApp();

  function logout() {
    clearToken();
    router.replace("/login");
  }

  return (
    <aside className="flex w-60 shrink-0 flex-col gap-2 p-4">
      <div className="mb-4 flex items-center gap-2 px-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white font-bold">
          W
        </div>
        <span className="font-bold">WAASW</span>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {nav.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-brand-500 text-white shadow-soft"
                  : "text-muted hover:bg-white dark:hover:bg-slate-800"
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              {t(item.key)}
            </Link>
          );
        })}
      </nav>

      <button
        onClick={logout}
        className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-muted hover:bg-white dark:hover:bg-slate-800"
      >
        <span className="text-lg">🚪</span>
        {t("nav.logout")}
      </button>
    </aside>
  );
}
