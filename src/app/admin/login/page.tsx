import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getAuthenticatedAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const admin = await getAuthenticatedAdmin();
  if (admin) {
    redirect("/admin/dashboard");
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <div className="rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">
          openthought.com · Admin Access
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-foreground">Admin Sign In</h1>
        <p className="mt-1 text-sm text-muted">
          Manage categories and publish bilingual thoughts in OpenThought.
        </p>

        <AdminLoginForm />

        <div className="mt-6 border-t border-border pt-4 text-center">
          <Link href="/" className="text-xs text-muted hover:text-foreground">
            ← Back to OpenThought home
          </Link>
        </div>
      </div>
    </main>
  );
}
