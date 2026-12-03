import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { EditorialHeader } from "@/components/layout/EditorialHeader";
import { getAuthenticatedUser } from "@/lib/auth/session";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (user) {
    redirect("/my-thoughts");
  }

  const { draft } = await searchParams;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EditorialHeader user={null} />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-12">
        <div className="rounded-2xl border border-border bg-surface p-8 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            OpenThought · Private by Default
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-foreground">Start your thought library</h1>
          <p className="mt-1 text-sm text-muted">
            Every thought you save stays private unless you choose to submit it for review.
          </p>

          <AuthForm mode="register" initialDraft={draft ?? ""} />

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
