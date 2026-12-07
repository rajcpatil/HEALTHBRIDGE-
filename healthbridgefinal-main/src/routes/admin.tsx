import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { LogOut, ShieldCheck } from "lucide-react";
import { useApp } from "@/lib/app-store";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Hospital Admin Portal — HealthBridge" },
      {
        name: "description",
        content:
          "Manage hospital beds, instruments, insurance panels, ambulances, connected patients, and hospital/admin profiles.",
      },
    ],
  }),
  component: AdminPortalPage,
});

function AdminPortalPage() {
  const { authRole, authReady, signOut } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (authReady && authRole !== "admin") {
      navigate({ to: "/login" });
    }
  }, [authReady, authRole, navigate]);

  if (!authReady || authRole !== "admin") return null;

  return (
    <div className="flex h-screen flex-col bg-background">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-card px-4 py-2.5 text-sm">
        <span className="inline-flex items-center gap-2 font-extrabold text-primary">
          <ShieldCheck className="size-4" />
          HealthBridge Admin Portal
        </span>

        <button
          type="button"
          onClick={() => {
            signOut();
            navigate({ to: "/login" });
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border bg-background px-3 py-1.5 font-bold text-foreground transition hover:bg-accent"
        >
          <LogOut className="size-4" />
          Log out
        </button>
      </div>

      <iframe
        src="/admin.html"
        title="HealthBridge Admin Dashboard"
        className="w-full flex-1 border-0"
      />
    </div>
  );
}
