import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Ambient, BachaoMark } from "@/components/brand";
import { useApp, type UserProfile } from "@/lib/app-store";

const empty: UserProfile = {
  fullName: "",
  email: "",
  phone: "",
  age: "",
  bloodGroup: "",
  aadhaar: "",
  city: "",
  emergencyContact: "",
  insurer: "",
  policyNumber: "",
  conditions: "",
};

const fields: { key: keyof UserProfile; label: string; type?: string; wide?: boolean }[] = [
  { key: "fullName", label: "Full name" },
  { key: "email", label: "Email", type: "email" },
  { key: "phone", label: "Mobile number", type: "tel" },
  { key: "age", label: "Age (auto-adjusts site text size)", type: "number" },
  { key: "bloodGroup", label: "Blood group" },
  { key: "city", label: "City / area" },
  { key: "aadhaar", label: "Aadhaar number" },
  { key: "emergencyContact", label: "Emergency contact" },
  { key: "insurer", label: "Insurance provider" },
  { key: "policyNumber", label: "Policy number" },
  { key: "conditions", label: "Known conditions, allergies, past surgeries", wide: true },
];

type AdminSignupForm = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  hospitalName: string;
  regNumber: string;
  address: string;
  hospitalContact: string;
  designation: string;
  docs: FileList | null;
  agreed: boolean;
};

const emptyAdminSignup: AdminSignupForm = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  hospitalName: "",
  regNumber: "",
  address: "",
  hospitalContact: "",
  designation: "",
  docs: null,
  agreed: false,
};

export function AuthScreen() {
  const { user, setUser, signInAsAdmin, theme, toggleTheme } = useApp();
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState<"patient" | "admin">("patient");

  // Patient login & register state
  const [loginIdentifier, setLoginIdentifier] = useState(user?.phone || user?.email || "");
  const [loginPassword, setLoginPassword] = useState("");
  const [form, setForm] = useState<UserProfile>(user ?? empty);

  // Admin login state
  const [adminEmail, setAdminEmail] = useState("anirudh.kulkarni@citygeneralpune.org");
  const [adminId, setAdminId] = useState("EMP-CGH-1042");
  const [adminPassword, setAdminPassword] = useState("");

  // Admin signup state
  const [adminForm, setAdminForm] = useState<AdminSignupForm>(emptyAdminSignup);
  const [showAdminPw, setShowAdminPw] = useState(false);
  const [showAdminConfPw, setShowAdminConfPw] = useState(false);

  const [error, setError] = useState("");
  const navigate = useNavigate();

  const inputCls =
    "mt-1.5 w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div className="relative min-h-screen">
      <Ambient />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-2xl flex-col px-5 py-6">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-brand-gradient text-primary-foreground shadow-[var(--shadow-glow)]">
              <BachaoMark />
            </span>
            <div>
              <span className="font-display block text-xl leading-tight font-extrabold">
                HealthBridge
              </span>
              <span className="block text-[11px] font-bold tracking-wider text-primary uppercase">
                Live emergency access
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex items-center gap-2 rounded-xl border-2 bg-card px-3 py-2 text-sm font-bold text-foreground transition hover:bg-accent"
          >
            {theme === "dark" ? (
              <>
                <Sun className="size-4 text-warn" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="size-4 text-primary" />
                <span>Dark</span>
              </>
            )}
          </button>
        </header>

        <main className="my-auto py-8">
          <div className="card-surface p-6 sm:p-8">
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
              Welcome to HealthBridge
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Sign in or create your account to continue
            </p>

            {/* Segmented Log in / Sign up toggle */}
            <div className="mt-5 grid grid-cols-2 rounded-2xl bg-mint p-1.5">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setError("");
                }}
                className={`rounded-xl py-2.5 text-sm font-extrabold transition ${
                  authMode === "login"
                    ? "bg-card text-primary shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setError("");
                }}
                className={`rounded-xl py-2.5 text-sm font-extrabold transition ${
                  authMode === "register"
                    ? "bg-card text-primary shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Sign up
              </button>
            </div>

            {/* Continue as role selector */}
            <div className="mt-5">
              <p className="text-sm font-bold">Continue as</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setRole("patient");
                    setError("");
                  }}
                  className={`rounded-2xl border-2 p-4 text-left transition ${
                    role === "patient"
                      ? "border-primary bg-mint/70"
                      : "border-border bg-card hover:bg-accent/50"
                  }`}
                >
                  <span className="block text-sm font-extrabold">Patient</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    Access health services
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRole("admin");
                    setError("");
                  }}
                  className={`rounded-2xl border-2 p-4 text-left transition ${
                    role === "admin"
                      ? "border-primary bg-mint/70"
                      : "border-border bg-card hover:bg-accent/50"
                  }`}
                >
                  <span className="block text-sm font-extrabold">Hospital Admin</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    Manage hospital
                  </span>
                </button>
              </div>
            </div>

            {/* 1. Admin Log in */}
            {role === "admin" && authMode === "login" && (
              <form
                className="mt-6 space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!adminEmail.trim() || !adminId.trim()) {
                    setError("Please enter your official admin email and employee ID.");
                    return;
                  }
                  setError("");
                  signInAsAdmin();
                  navigate({ to: "/admin" });
                }}
              >
                <label className="block">
                  <span className="text-sm font-bold">Official email</span>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-bold">Employee ID</span>
                  <input
                    type="text"
                    value={adminId}
                    onChange={(e) => setAdminId(e.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-bold">Password</span>
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className={inputCls}
                  />
                </label>

                {error && <p className="text-sm font-bold text-crit">{error}</p>}

                <button
                  type="submit"
                  className="w-full rounded-2xl bg-primary py-3.5 text-sm font-extrabold text-primary-foreground transition hover:brightness-105"
                >
                  Log in as Hospital Admin
                </button>

                <p className="text-center text-sm text-muted-foreground">
                  Need a hospital admin account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("register");
                      setError("");
                    }}
                    className="font-bold text-primary hover:underline"
                  >
                    Sign up
                  </button>
                </p>
              </form>
            )}

            {/* 2. Admin Sign up (matching uploaded design) */}
            {role === "admin" && authMode === "register" && (
              <form
                className="mt-6 space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  const requiredFields: [string, string][] = [
                    [adminForm.fullName, "Admin full name"],
                    [adminForm.email, "Official email"],
                    [adminForm.phone, "Mobile number"],
                    [adminForm.password, "Password"],
                    [adminForm.confirmPassword, "Confirm password"],
                    [adminForm.hospitalName, "Hospital name"],
                    [adminForm.regNumber, "Hospital registration ID"],
                    [adminForm.address, "Hospital address"],
                    [adminForm.hospitalContact, "Hospital contact number"],
                    [adminForm.designation, "Designation"],
                  ];
                  const missing = requiredFields.find(([v]) => !v.trim());
                  if (missing) {
                    setError(`Please fill in "${missing[1]}" — all fields are compulsory.`);
                    return;
                  }
                  if (adminForm.phone.replace(/\D/g, "").length < 10) {
                    setError("Please enter a valid 10-digit mobile number.");
                    return;
                  }
                  if (adminForm.password.length < 6) {
                    setError("Password must be at least 6 characters.");
                    return;
                  }
                  if (adminForm.password !== adminForm.confirmPassword) {
                    setError("Passwords do not match.");
                    return;
                  }
                  if (!adminForm.agreed) {
                    setError("Please agree to the Terms & Conditions and Privacy Policy.");
                    return;
                  }
                  setError("");
                  try {
                    localStorage.setItem(
                      "hb.adminProfileData",
                      JSON.stringify({
                        hospitalProfile: {
                          name: adminForm.hospitalName.trim(),
                          regNumber: adminForm.regNumber.trim(),
                          address: adminForm.address.trim(),
                          contact: adminForm.hospitalContact.trim(),
                          email: adminForm.email.trim(),
                        },
                        adminProfile: {
                          fullName: adminForm.fullName.trim(),
                          email: adminForm.email.trim(),
                          contact: adminForm.phone.trim(),
                          designation: adminForm.designation.trim(),
                        },
                      }),
                    );
                  } catch {
                    /* ignore */
                  }
                  signInAsAdmin();
                  navigate({ to: "/admin" });
                }}
              >
                <label className="block">
                  <span className="text-sm font-bold">Admin full name</span>
                  <input
                    type="text"
                    required
                    value={adminForm.fullName}
                    onChange={(e) => setAdminForm({ ...adminForm, fullName: e.target.value })}
                    className={inputCls}
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-bold">Official email</span>
                    <input
                      type="email"
                      required
                      value={adminForm.email}
                      onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                      className={inputCls}
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-bold">Mobile number</span>
                    <input
                      type="tel"
                      required
                      value={adminForm.phone}
                      onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
                      className={inputCls}
                    />
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-bold">Password</span>
                    <div className="relative mt-1.5">
                      <input
                        type={showAdminPw ? "text" : "password"}
                        required
                        value={adminForm.password}
                        onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                        className="w-full rounded-xl border bg-background py-3 pr-14 pl-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPw((s) => !s)}
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-extrabold text-primary"
                      >
                        {showAdminPw ? "Hide" : "Show"}
                      </button>
                    </div>
                  </label>
                  <label className="block">
                    <span className="text-sm font-bold">Confirm password</span>
                    <div className="relative mt-1.5">
                      <input
                        type={showAdminConfPw ? "text" : "password"}
                        required
                        value={adminForm.confirmPassword}
                        onChange={(e) =>
                          setAdminForm({ ...adminForm, confirmPassword: e.target.value })
                        }
                        className="w-full rounded-xl border bg-background py-3 pr-14 pl-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminConfPw((s) => !s)}
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-extrabold text-primary"
                      >
                        {showAdminConfPw ? "Hide" : "Show"}
                      </button>
                    </div>
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-bold">Hospital name</span>
                    <input
                      type="text"
                      required
                      value={adminForm.hospitalName}
                      onChange={(e) => setAdminForm({ ...adminForm, hospitalName: e.target.value })}
                      className={inputCls}
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-bold">Hospital registration ID</span>
                    <input
                      type="text"
                      required
                      value={adminForm.regNumber}
                      onChange={(e) => setAdminForm({ ...adminForm, regNumber: e.target.value })}
                      className={inputCls}
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-sm font-bold">Hospital address</span>
                  <input
                    type="text"
                    required
                    value={adminForm.address}
                    onChange={(e) => setAdminForm({ ...adminForm, address: e.target.value })}
                    className={inputCls}
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-bold">Hospital contact number</span>
                    <input
                      type="tel"
                      required
                      value={adminForm.hospitalContact}
                      onChange={(e) =>
                        setAdminForm({ ...adminForm, hospitalContact: e.target.value })
                      }
                      className={inputCls}
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-bold">Designation</span>
                    <input
                      type="text"
                      required
                      value={adminForm.designation}
                      onChange={(e) => setAdminForm({ ...adminForm, designation: e.target.value })}
                      className={inputCls}
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-sm font-bold">Hospital verification documents</span>
                  <input
                    type="file"
                    multiple
                    onChange={(e) => setAdminForm({ ...adminForm, docs: e.target.files })}
                    className="mt-1.5 w-full rounded-xl border bg-background px-3 py-2.5 text-sm file:mr-3 file:rounded-lg file:border file:border-border file:bg-muted file:px-3 file:py-1 file:text-xs file:font-bold"
                  />
                </label>

                <div className="rounded-2xl bg-mint px-4 py-3 text-xs font-medium text-muted-foreground">
                  Admin access is granted only after we verify your hospital and a super-admin
                  approves your account.
                </div>

                <label className="flex items-center gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={adminForm.agreed}
                    onChange={(e) => setAdminForm({ ...adminForm, agreed: e.target.checked })}
                    className="size-4 rounded border-border accent-primary"
                  />
                  <span>I agree to the Terms &amp; Conditions and Privacy Policy.</span>
                </label>

                {error && <p className="text-sm font-bold text-crit">{error}</p>}

                <button
                  type="submit"
                  className="w-full rounded-2xl bg-primary py-3.5 text-sm font-extrabold text-primary-foreground transition hover:brightness-105"
                >
                  Create account
                </button>

                <p className="text-center text-sm text-muted-foreground">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("login");
                      setError("");
                    }}
                    className="font-bold text-primary hover:underline"
                  >
                    Log in
                  </button>
                </p>
              </form>
            )}

            {/* 3. Patient Log in */}
            {role === "patient" && authMode === "login" && (
              <form
                className="mt-6 space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!loginIdentifier.trim()) {
                    setError("Please enter your mobile number or email to log in.");
                    return;
                  }
                  setError("");
                  if (user) {
                    setUser(user);
                  } else {
                    const isEmail = loginIdentifier.includes("@");
                    setUser({
                      ...empty,
                      fullName: isEmail ? loginIdentifier.split("@")[0] || "Patient" : "Patient",
                      email: isEmail ? loginIdentifier.trim() : "",
                      phone: isEmail ? "" : loginIdentifier.trim(),
                    });
                  }
                  navigate({ to: "/who-is-using" });
                }}
              >
                <label className="block">
                  <span className="text-sm font-bold">Mobile number or Email</span>
                  <input
                    type="text"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="Enter your registered mobile or email"
                    className={inputCls}
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-bold">Password</span>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={inputCls}
                  />
                </label>

                {error && <p className="text-sm font-bold text-crit">{error}</p>}

                <button
                  type="submit"
                  className="w-full rounded-2xl bg-primary py-3.5 text-sm font-extrabold text-primary-foreground transition hover:brightness-105"
                >
                  Log in as Patient
                </button>

                <p className="text-center text-sm text-muted-foreground">
                  New user?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("register");
                      setError("");
                    }}
                    className="font-bold text-primary hover:underline"
                  >
                    Sign up
                  </button>
                </p>
              </form>
            )}

            {/* 4. Patient Sign up */}
            {role === "patient" && authMode === "register" && (
              <form
                className="mt-6"
                onSubmit={(e) => {
                  e.preventDefault();
                  const missing = fields.find((f) => !form[f.key].trim());
                  if (missing) {
                    setError(`Please fill in "${missing.label}" — all fields are compulsory.`);
                    return;
                  }
                  if (form.phone.replace(/\D/g, "").length < 10) {
                    setError("Please enter a valid 10-digit mobile number.");
                    return;
                  }
                  const ageNum = Number(form.age);
                  if (!Number.isFinite(ageNum) || ageNum < 1 || ageNum > 120) {
                    setError("Please enter a valid positive age between 1 and 120.");
                    return;
                  }
                  setError("");
                  setUser(form);
                  navigate({ to: "/who-is-using" });
                }}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  {fields.map((f) => (
                    <label key={f.key} className={f.wide ? "sm:col-span-2" : ""}>
                      <span className="text-sm font-bold">{f.label} *</span>
                      {f.wide ? (
                        <textarea
                          rows={3}
                          required
                          value={form[f.key]}
                          onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                          className={inputCls}
                        />
                      ) : (
                        <input
                          type={f.type ?? "text"}
                          required
                          min={f.key === "age" ? 1 : undefined}
                          max={f.key === "age" ? 120 : undefined}
                          value={form[f.key]}
                          onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                          className={inputCls}
                        />
                      )}
                    </label>
                  ))}
                </div>

                {error && <p className="mt-3 text-sm font-bold text-crit">{error}</p>}

                <button
                  type="submit"
                  className="mt-5 w-full rounded-2xl bg-primary py-3.5 text-sm font-extrabold text-primary-foreground transition hover:brightness-105"
                >
                  Create account
                </button>

                <p className="mt-4 text-center text-sm text-muted-foreground">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("login");
                      setError("");
                    }}
                    className="font-bold text-primary hover:underline"
                  >
                    Log in
                  </button>
                </p>
              </form>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
