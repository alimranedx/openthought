"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Locale } from "@/i18n";

interface AuthFormProps {
  mode: "login" | "register";
  nextPath?: string;
  initialDraft?: string;
  locale?: Locale;
}

export function AuthForm({
  mode,
  nextPath = "/my-thoughts",
  initialDraft = "",
  locale = "en",
}: AuthFormProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [preferredLocale, setPreferredLocale] = useState<"en" | "bn">(locale);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isBn = locale === "bn";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint = mode === "register" ? "/api/v1/auth/register" : "/api/v1/auth/login";
      const payload =
        mode === "register"
          ? {
              displayName,
              username,
              email,
              phone: phone.trim() || null,
              password,
              preferredLocale,
            }
          : { identifier, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        return;
      }

      const target =
        initialDraft && nextPath === "/my-thoughts"
          ? `/my-thoughts?draft=${encodeURIComponent(initialDraft)}`
          : nextPath;

      router.push(target);
      router.refresh();
    } catch {
      setError(isBn ? "নেটওয়ার্ক ত্রুটি হয়েছে। আবার চেষ্টা করুন।" : "Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {mode === "register" ? (
        <>
          <div>
            <label htmlFor="displayName" className="block text-sm font-medium text-foreground">
              {isBn ? "প্রদর্শিত নাম" : "Display Name"}
            </label>
            <input
              id="displayName"
              name="displayName"
              type="text"
              required
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={isBn ? "যেমন: সামিরা চৌধুরী" : "e.g., Ayesha Rahman"}
              className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-foreground">
                {isBn ? "ইউজারনেম" : "Username"}
              </label>
              <input
                id="username"
                name="new_username"
                type="text"
                required
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ayesha_r"
                className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-accent"
              />
            </div>

            <div>
              <label htmlFor="preferredLocale" className="block text-sm font-medium text-foreground">
                {isBn ? "পছন্দের ভাষা" : "Preferred UI Language"}
              </label>
              <select
                id="preferredLocale"
                name="preferredLocale"
                value={preferredLocale}
                onChange={(e) => setPreferredLocale(e.target.value as "en" | "bn")}
                className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm text-foreground"
              >
                <option value="en">English</option>
                <option value="bn">বাংলা (Bangla)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-foreground">
                {isBn ? "ইমেইল ঠিকানা" : "Email Address"}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@openthought.com"
                className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-accent"
              />
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-foreground">
                {isBn ? "ফোন নম্বর (ঐচ্ছিক)" : "Phone Number (Optional)"}
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01711000000"
                className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-accent"
              />
            </div>
          </div>
        </>
      ) : (
        <div>
          <label htmlFor="identifier" className="block text-sm font-medium text-foreground">
            {isBn ? "ফোন, ইমেইল বা ইউজারনেম" : "Phone, Email, or Username"}
          </label>
          <input
            id="identifier"
            name="identifier"
            type="text"
            required
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="01700000001 or reader@openthought.com"
            className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-accent"
          />
        </div>
      )}

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-foreground">
          {isBn ? "পাসওয়ার্ড" : "Password"}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={mode === "register" ? 8 : 1}
          autoComplete={mode === "register" ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={
            mode === "register"
              ? isBn
                ? "কমপক্ষে ৮ অক্ষর"
                : "At least 8 characters"
              : isBn
                ? "আপনার পাসওয়ার্ড লিখুন"
                : "Enter your password"
          }
          className="mt-1.5 w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-accent"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-[#6e6a65] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {submitting
          ? isBn
            ? "অপেক্ষা করুন..."
            : "Please wait..."
          : mode === "register"
            ? isBn
              ? "আমার ব্যক্তিগত লাইব্রেরি তৈরি করুন"
              : "Create My Private Space"
            : isBn
              ? "সাইন ইন করুন"
              : "Sign In"}
      </button>

      <p className="pt-2 text-center text-xs text-muted">
        {mode === "register" ? (
          <>
            {isBn ? "ইতিমধ্যেই অ্যাকাউন্ট আছে? " : "Already have an account? "}
            <Link
              href={isBn ? "/login?lang=bn" : "/login"}
              className="font-medium text-foreground underline"
            >
              {isBn ? "সাইন ইন" : "Sign In"}
            </Link>
          </>
        ) : (
          <>
            {isBn ? "OpenThought-এ নতুন? " : "New to OpenThought? "}
            <Link
              href={isBn ? "/register?lang=bn" : "/register"}
              className="font-medium text-foreground underline"
            >
              {isBn ? "অ্যাকাউন্ট তৈরি করুন" : "Create an account"}
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
