import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  BadgeCheck,
  Clock,
  FileText,
  HeartPulse,
  IdCard,
  KeyRound,
  LogOut,
  MapPin,
  MonitorSmartphone,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { BachaoMark } from "@/components/brand";
import { useApp } from "@/lib/app-store";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile Status & Health Card — HealthBridge" },
      {
        name: "description",
        content:
          "Your HealthBridge health card: registration details, medical history, insurance documents, Aadhaar, age and fitness certificates and location allowance.",
      },
      { property: "og:title", content: "Profile Status & Health Card — HealthBridge" },
      {
        property: "og:description",
        content: "One health card carrying every document a hospital asks for in an emergency.",
      },
    ],
  }),
  component: Profile,
});

const documents = [
  { icon: FileText, name: "Medical history & reports", note: "3 reports uploaded · last: blood panel, 12 Jul" },
  { icon: ShieldCheck, name: "Insurance documents", note: "Policy PDF + e-card verified" },
  { icon: HeartPulse, name: "Health card / certificate", note: "Issued by HealthBridge · valid 1 year" },
  { icon: BadgeCheck, name: "Fitness certificate", note: "Uploaded · verified by Dr. N. Sharma" },
  { icon: IdCard, name: "Aadhaar card", note: "Masked & encrypted · KYC complete" },
  { icon: FileText, name: "Age certificate", note: "Birth certificate on file" },
  { icon: MapPin, name: "Location allowance", note: "Live location sharing enabled for emergencies" },
];

type UploadedDoc = {
  fileName: string;
  sizeLabel: string;
  updatedAt: string;
  dataUrl: string;
};

type PatientSecurityState = {
  twoFactor: boolean;
  lastLogin: string;
  sessions: { id: string; device: string; location: string; active: string; current?: boolean }[];
  loginActivity: { time: string; device: string; location: string; status: string }[];
  permissions: { id: string; label: string; enabled: boolean }[];
};

const defaultSecurity: PatientSecurityState = {
  twoFactor: true,
  lastLogin: "Today · Chrome on Windows",
  sessions: [
    { id: "s1", device: "Chrome on Windows 11", location: "Pune, India", active: "Active now", current: true },
    { id: "s2", device: "HealthBridge Mobile · Android", location: "Pune, India", active: "3 hours ago" },
  ],
  loginActivity: [
    { time: "Today, current session", device: "Chrome · Windows 11", location: "Pune, IN", status: "Success" },
    { time: "Yesterday, 08:40 PM", device: "HealthBridge Mobile", location: "Pune, IN", status: "Success" },
    { time: "04 Dec 2026, 11:12 AM", device: "Chrome · Windows 11", location: "Pune, IN", status: "Success" },
  ],
  permissions: [
    { id: "p1", label: "Share health card & allergies on ambulance booking", enabled: true },
    { id: "p2", label: "Live GPS location sharing during emergencies", enabled: true },
    { id: "p3", label: "Allow hospital desk to verify insurance pre-auth", enabled: true },
    { id: "p4", label: "Bachao Bot hands-free voice dispatch", enabled: true },
  ],
};

function Profile() {
  const { user, signOut } = useApp();
  const navigate = useNavigate();
  const [sec, setSec] = useState<PatientSecurityState>(defaultSecurity);
  const [docsMap, setDocsMap] = useState<Record<string, UploadedDoc>>({});
  const [showPwForm, setShowPwForm] = useState(false);
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confPw, setConfPw] = useState("");
  const [pwMsg, setPwMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("hb.patientSecurity");
      if (raw) setSec(JSON.parse(raw) as PatientSecurityState);
      const rawDocs = localStorage.getItem("hb.patientDocs");
      if (rawDocs) setDocsMap(JSON.parse(rawDocs) as Record<string, UploadedDoc>);
    } catch {
      /* ignore */
    }
  }, []);

  const handleDocUpload = (docName: string, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const sizeKb = Math.max(1, Math.round(file.size / 1024));
      const sizeLabel = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
      const next: Record<string, UploadedDoc> = {
        ...docsMap,
        [docName]: {
          fileName: file.name,
          sizeLabel,
          updatedAt: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
          dataUrl: typeof reader.result === "string" ? reader.result : "",
        },
      };
      setDocsMap(next);
      try {
        localStorage.setItem("hb.patientDocs", JSON.stringify(next));
      } catch {
        /* ignore */
      }
    };
    reader.readAsDataURL(file);
  };

  const updateSec = (next: PatientSecurityState) => {
    setSec(next);
    try {
      localStorage.setItem("hb.patientSecurity", JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  if (!user) {
    return (
      <AppShell title="Profile status" subtitle="Register to unlock your HealthBridge health card.">
        <div className="card-surface p-8 text-center">
          <p className="text-muted-foreground">You are not signed in yet.</p>
          <Link
            to="/login"
            className="mt-4 inline-block rounded-xl bg-primary px-6 py-3 font-extrabold text-primary-foreground"
          >
            Register / log in
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Profile status"
      subtitle="Your registration details, documents and health card — ready to show at any hospital desk."
    >
      <div className="overflow-hidden rounded-2xl bg-brand-gradient p-6 text-primary-foreground shadow-[var(--shadow-lift)]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-card/20">
            <BachaoMark size={30} />
          </span>
          <div className="flex-1">
            <p className="text-xs font-bold tracking-widest uppercase opacity-90">
              HealthBridge Health Card
            </p>
            <p className="font-display text-2xl font-extrabold">{user.fullName}</p>
            <p className="text-sm opacity-90">
              {user.age ? `${user.age} yrs · ` : ""}
              {user.bloodGroup || "Blood group not set"} · {user.city || "City not set"}
            </p>
          </div>
          <div className="text-right text-sm">
            <p className="opacity-90">Policy</p>
            <p className="font-extrabold">{user.policyNumber || "—"}</p>
            <p className="opacity-90">{user.insurer || "No insurer linked"}</p>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="card-surface p-5">
          <h2 className="text-lg font-extrabold">Registration details</h2>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Full name" value={user.fullName} />
            <Field label="Email" value={user.email} />
            <Field label="Phone" value={user.phone} />
            <Field label="Age" value={user.age} />
            <Field label="Blood group" value={user.bloodGroup} />
            <Field label="City" value={user.city} />
            <Field label="Aadhaar" value={user.aadhaar ? `XXXX XXXX ${user.aadhaar.slice(-4)}` : ""} />
            <Field label="Emergency contact" value={user.emergencyContact} />
          </dl>
          <Link to="/login" className="mt-4 inline-block text-sm font-bold text-primary">
            Edit details →
          </Link>
        </div>

        <div className="card-surface p-5">
          <h2 className="text-lg font-extrabold">Medical history</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {user.conditions || "No known conditions recorded. Add allergies, chronic illness or past surgeries."}
          </p>
          <div className="mt-4 rounded-xl bg-mint p-4 text-sm">
            <p className="font-bold">Shared automatically during an emergency</p>
            <p className="text-muted-foreground">
              When you book an ambulance, your blood group, allergies and insurer are sent ahead to
              the hospital's emergency desk.
            </p>
          </div>
        </div>
      </div>

      <h2 className="mt-7 mb-3 text-xl font-extrabold">Documents</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {documents.map(({ icon: Icon, name, note }) => {
          const uploaded = docsMap[name];
          return (
            <div key={name} className="card-surface flex items-start gap-3 p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-mint text-primary">
                <Icon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{name}</p>
                {uploaded ? (
                  <p className="truncate text-sm font-semibold text-ok">
                    ✓ {uploaded.fileName} ({uploaded.sizeLabel} · {uploaded.updatedAt})
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">{note}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {uploaded?.dataUrl && (
                  <a
                    href={uploaded.dataUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border-2 px-2.5 py-1.5 text-xs font-bold hover:bg-accent"
                  >
                    View
                  </a>
                )}
                <label className="flex cursor-pointer items-center gap-1 rounded-lg border-2 px-3 py-1.5 text-xs font-bold hover:bg-accent">
                  <Upload className="size-3.5" /> {uploaded ? "Replace" : "Update"}
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                    className="sr-only"
                    onChange={(e) => handleDocUpload(name, e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      <h2 className="mt-8 mb-3 text-xl font-extrabold">Account and security</h2>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card-surface space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
            <div>
              <p className="flex items-center gap-2 font-bold">
                <KeyRound className="size-4 text-primary" /> Password
              </p>
              <p className="text-xs text-muted-foreground">Update your HealthBridge login password</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowPwForm((v) => !v);
                setPwMsg(null);
              }}
              className="rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold hover:bg-accent"
            >
              {showPwForm ? "Cancel" : "Change password"}
            </button>
          </div>

          {showPwForm && (
            <form
              className="space-y-3 rounded-xl bg-mint p-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!curPw || newPw.length < 6 || newPw !== confPw) {
                  setPwMsg({
                    kind: "err",
                    text: "Enter current password and matching new passwords (min 6 chars).",
                  });
                  return;
                }
                setCurPw("");
                setNewPw("");
                setConfPw("");
                setShowPwForm(false);
                setPwMsg({ kind: "ok", text: "Password updated successfully." });
              }}
            >
              <input
                type="password"
                value={curPw}
                onChange={(e) => setCurPw(e.target.value)}
                placeholder="Current password"
                className="w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none"
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="New password (min 6)"
                  className="w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none"
                />
                <input
                  type="password"
                  value={confPw}
                  onChange={(e) => setConfPw(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-primary px-4 py-2 text-xs font-extrabold text-primary-foreground"
              >
                Save new password
              </button>
            </form>
          )}

          {pwMsg && (
            <p className={`text-xs font-bold ${pwMsg.kind === "ok" ? "text-ok" : "text-crit"}`}>
              {pwMsg.text}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
            <div>
              <p className="font-bold">Two-factor authentication</p>
              <p className="text-xs text-muted-foreground">
                Require OTP verification when signing in on a new device
              </p>
            </div>
            <button
              type="button"
              onClick={() => updateSec({ ...sec, twoFactor: !sec.twoFactor })}
              className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                sec.twoFactor ? "bg-ok-bg text-ok" : "bg-crit-bg text-crit"
              }`}
            >
              {sec.twoFactor ? "Enabled" : "Disabled"}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
            <div>
              <p className="flex items-center gap-2 font-bold">
                <Clock className="size-4 text-primary" /> Last login
              </p>
              <p className="text-xs text-muted-foreground">{sec.lastLogin}</p>
            </div>
            <span className="rounded-full bg-ok-bg px-3 py-1 text-xs font-extrabold text-ok">
              Verified
            </span>
          </div>

          <div>
            <p className="mb-2 font-bold">Access permissions</p>
            <div className="space-y-2">
              {sec.permissions.map((perm) => (
                <label
                  key={perm.id}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-mint px-3 py-2.5 text-xs font-semibold"
                >
                  <span>{perm.label}</span>
                  <input
                    type="checkbox"
                    checked={perm.enabled}
                    onChange={() =>
                      updateSec({
                        ...sec,
                        permissions: sec.permissions.map((p) =>
                          p.id === perm.id ? { ...p, enabled: !p.enabled } : p,
                        ),
                      })
                    }
                    className="size-4 accent-primary"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="card-surface flex flex-col justify-between space-y-5 p-5">
          <div className="space-y-5">
            <div>
              <p className="mb-2 flex items-center gap-2 font-bold">
                <MonitorSmartphone className="size-4 text-primary" /> Active sessions
              </p>
              <div className="space-y-2">
                {sec.sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 rounded-xl border p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold">{s.device}</p>
                      <p className="text-muted-foreground">
                        {s.location} · {s.active}
                      </p>
                    </div>
                    {s.current ? (
                      <span className="rounded-full bg-ok-bg px-2.5 py-1 font-extrabold text-ok">
                        Current
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          updateSec({
                            ...sec,
                            sessions: sec.sessions.filter((x) => x.id !== s.id),
                          })
                        }
                        className="rounded-lg bg-crit-bg px-2.5 py-1 font-extrabold text-crit"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 font-bold">Login activity</p>
              <div className="space-y-2">
                {sec.loginActivity.map((a, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 rounded-xl bg-mint px-3 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold">{a.device}</p>
                      <p className="text-muted-foreground">
                        {a.time} · {a.location}
                      </p>
                    </div>
                    <span className="rounded-full bg-ok-bg px-2.5 py-0.5 font-extrabold text-ok">
                      {a.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              signOut();
              navigate({ to: "/login" });
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-crit-bg py-3 text-sm font-extrabold text-crit transition hover:brightness-95"
          >
            <LogOut className="size-4" />
            Logout
          </button>
        </div>
      </div>
    </AppShell>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="font-semibold">{value || "—"}</dd>
    </div>
  );
}
