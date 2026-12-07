import { redirect } from "next/navigation";
import { getBlogAdmin, googleAdminEnabled } from "@/lib/admin-auth";
import { signOut } from "../actions";
import AdminSessionTimer from "../AdminSessionTimer";
import { buttonClass } from "../controls";
import LoginForm from "./LoginForm";
import SetupCodeForm from "./SetupCodeForm";

const googleMessages = {
  cancelled: "Google sign-in was cancelled. You can try again.",
  denied: "This Google account does not have portfolio admin access.",
  failed: "Google sign-in could not be completed. Try again or sign in with email.",
  unavailable: "Portfolio admin access could not be checked. Verify the Supabase setup.",
};

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ google?: string; expired?: string }> }) {
  const [admin, { google, expired }] = await Promise.all([getBlogAdmin(), searchParams]);
  const { state } = admin;
  if (state === "admin") redirect("/admin");
  const googleMessage = google && Object.hasOwn(googleMessages, google) ? googleMessages[google as keyof typeof googleMessages] : null;

  return (
    <section className="mx-auto mt-8 max-w-md rounded-[6px] border border-border bg-panel-a p-6 sm:mt-16 sm:p-8">
      <p className="flex items-center text-[22px] leading-none select-none" aria-hidden="true">
        <span className="font-bold text-text">bau</span>
        <span className="mx-[3px] inline-block h-[18px] w-[11px] rounded-[4px] bg-accent" />
        <span className="text-dim">works</span>
        <span className="ml-2.5 font-mono text-[11px] text-dim">Admin</span>
      </p>
      <h1 className="mt-6 text-xl font-semibold tracking-[-0.01em]">Sign in to the portfolio admin</h1>
      {(state === "signed-out" || state === "expired") && (
        <>
          <p className="mt-1.5 text-muted">Manage projects, blog posts and site copy.</p>
          {(state === "expired" || expired === "1") && <p role="status" className="mt-4 text-sm font-medium text-text">Your admin session expired. Sign in again to continue.</p>}
          {googleAdminEnabled && googleMessage && <p role="alert" className="mt-4 rounded-[4px] border border-danger px-3 py-2 text-sm text-danger">{googleMessage}</p>}
          <LoginForm googleEnabled={googleAdminEnabled} />
        </>
      )}
      {state === "unconfigured" && <p className="mt-4 text-muted">Configure Supabase to enable admin sign-in.</p>}
      {(state === "setup-required" || state === "setup-unconfigured") && (
        <>
          <p className="mt-4 text-muted">{state === "setup-required"
            ? "Enter your private setup code to activate this admin account. You’ll only need it once."
            : "Set a private setup code for this account in Supabase to activate admin access."}</p>
          {state === "setup-required" && <SetupCodeForm />}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <form action={signOut}><button className={buttonClass}>Sign out</button></form>
            <AdminSessionTimer initialRemainingMs={admin.remainingMs} />
          </div>
        </>
      )}
      {(state === "denied" || state === "unavailable") && (
        <>
          <p className="mt-4 text-muted">{state === "denied" ? "This account does not have blog admin access." : "Blog access could not be checked. Verify the Supabase setup."}</p>
          <form action={signOut} className="mt-5"><button className={buttonClass}>Sign out</button></form>
        </>
      )}
    </section>
  );
}
