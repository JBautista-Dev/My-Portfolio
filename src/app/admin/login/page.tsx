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
    <section className="mx-auto mt-8 max-w-md rounded-2xl border border-border-soft bg-panel-a p-6 sm:mt-12 sm:p-8">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Portfolio admin</h1>
      {(state === "signed-out" || state === "expired") && (
        <>
          <p className="mt-2 text-muted">Sign in to manage your projects and blog posts.</p>
          {(state === "expired" || expired === "1") && <p role="status" className="mt-4 text-sm font-medium text-text">Your admin session expired. Sign in again to continue.</p>}
          {googleAdminEnabled && googleMessage && <p role="alert" className="mt-4 text-sm font-medium text-text">{googleMessage}</p>}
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
