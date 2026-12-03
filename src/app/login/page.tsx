import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { getAuthenticatedUser } from "@/lib/auth/session";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (user) {
    redirect("/my-thoughts");
  }

  const { next } = await searchParams;
  const safeNext = next && next.startsWith("/") ? next : "/my-thoughts";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader user={null} />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-12">
        <div className="rounded-2xl border border-border bg-surface p-8 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            OpenThought · User Panel
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-foreground">Welcome back</h1>
          <p className="mt-1 text-sm text-muted">
            Sign in to access your private thought library, saved posts, and collections.
          </p>

          <AuthForm mode="login" nextPath={safeNext} />

          <div className="mt-6 border-t border-border pt-4 text-center">
            <Link href="/" className="text-xs text-muted hover:text-foreground">
              ← Back to OpenThought
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
