"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/i18n";
import { LanguageSwitch } from "@/components/LanguageSwitch";

export default function LoginPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim() || !password) {
      setError(t("login.missing"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim(), password }),
      });
      if (res.ok) {
        router.replace("/");
        router.refresh();
        return;
      }
      setError(res.status === 401 ? t("login.notFound") : t("login.unreachable"));
    } catch {
      setError(t("login.unreachable"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="pt-safe pb-safe flex min-h-dvh flex-col bg-asphalt text-dash">
      <div className="flex justify-end p-4">
        <LanguageSwitch tone="dark" />
      </div>

      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 pb-16">
        <div className="mb-8 flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-paper">
            <Image src="/logo.png" alt="Sultan Tracker" width={64} height={64} priority />
          </span>
          <div>
            <p className="text-lead font-semibold">{t("app.name")}</p>
            <p className="text-cap text-dash-dim">{t("app.tagline")}</p>
          </div>
        </div>

        <h1 className="text-title font-semibold">{t("login.title")}</h1>
        <p className="mt-2 text-dash-dim">{t("login.help")}</p>

        <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
          <Field
            id="code"
            label={t("login.code")}
            value={code}
            onChange={setCode}
            autoComplete="username"
            autoCapitalize="characters"
          />
          <Field
            id="password"
            label={t("login.password")}
            value={password}
            onChange={setPassword}
            type="password"
            autoComplete="current-password"
          />

          {error && (
            <p role="alert" className="rounded-md border border-lamp-red/40 bg-lamp-red/10 px-3 py-2 text-lamp-red">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="h-12 w-full rounded-md bg-saffron font-semibold text-asphalt transition-colors hover:bg-[#ff9a1a] disabled:opacity-60"
          >
            {busy ? t("login.busy") : t("login.submit")}
          </button>
        </form>
      </div>
    </main>
  );
}

function Field(props: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  autoComplete?: string;
  autoCapitalize?: string;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="mb-1.5 block text-cap text-dash-dim">
        {props.label}
      </label>
      <input
        id={props.id}
        name={props.id}
        type={props.type ?? "text"}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        autoComplete={props.autoComplete}
        autoCapitalize={props.autoCapitalize}
        spellCheck={false}
        className="h-12 w-full rounded-md border border-asphalt-line bg-asphalt-2 px-3 text-lead text-dash placeholder:text-dash-dim focus:border-saffron focus:outline-none"
      />
    </div>
  );
}
