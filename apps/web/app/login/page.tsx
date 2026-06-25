"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, setToken } from "@/lib/api";
import { useApp } from "@/lib/providers";
import Toggles from "@/components/Toggles";

export default function LoginPage() {
  const router = useRouter();
  const { t } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const path = mode === "login" ? "/auth/login" : "/auth/register";
      const res = await api<{ token: string }>(path, {
        method: "POST",
        json: { email, password, name },
      });
      setToken(res.token);
      router.replace("/dashboard");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center p-4">
      <div className="absolute end-4 top-4">
        <Toggles />
      </div>
      <div className="card w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500 text-white text-xl font-bold">
            W
          </div>
          <h1 className="text-xl font-bold">WAASW</h1>
          <p className="text-sm text-muted">{t("login.tagline")}</p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === "register" && (
            <input
              className="input"
              placeholder={t("login.name")}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}
          <input
            className="input"
            type="email"
            placeholder={t("login.email")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className="input"
            type="password"
            placeholder={t("login.password")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <p className="text-sm text-red-600 dark:text-red-300">{error}</p>}
          <button className="btn-primary w-full" disabled={loading}>
            {loading ? "..." : mode === "login" ? t("login.login") : t("login.register")}
          </button>
        </form>

        <button
          className="mt-4 w-full text-center text-sm text-brand-600 dark:text-brand-200"
          onClick={() => setMode(mode === "login" ? "register" : "login")}
        >
          {mode === "login" ? t("login.noAccount") : t("login.haveAccount")}
        </button>
      </div>
    </div>
  );
}
