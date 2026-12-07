import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { BachaoMark } from "@/components/brand";
import { useApp } from "@/lib/app-store";
import { hospitals } from "@/lib/health-data";

export const Route = createFileRoute("/family")({
  head: () => ({
    meta: [
      { title: "Family Health Profiles — HealthBridge" },
      {
        name: "description",
        content:
          "Switch between family member health profiles, view hospital matches and upcoming care, and add new family members.",
      },
    ],
  }),
  component: FamilyPage,
});

const relations = ["Spouse", "Son", "Daughter", "Mother", "Father", "Sibling", "Other"];
const bloodGroups = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
const insurers = [
  "Family floater (Star Health)",
  "Star Health",
  "HDFC Ergo",
  "ICICI Lombard",
  "Care Health",
  "CGHS",
  "National Insurance",
];

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function FamilyPage() {
  const {
    user,
    familyMembers,
    activeFamilyId,
    setActiveFamilyId,
    addFamilyMember,
    removeFamilyMember,
  } = useApp();

  const [name, setName] = useState("");
  const [relation, setRelation] = useState("Spouse");
  const [age, setAge] = useState("30");
  const [bloodGroup, setBloodGroup] = useState("A+");
  const [insurer, setInsurer] = useState(insurers[0]!);
  const [error, setError] = useState("");
  const nameInputRef = useRef<HTMLInputElement>(null);

  return (
    <AppShell
      title="Family"
      subtitle="Each family member gets their own health profile, insurance cover and best hospital match."
    >
      {/* Profile Switcher ("Who is using HealthBridge?") */}
      <div className="card-surface mb-6 p-6 text-center">
        <div className="mb-2 inline-flex items-center gap-2 text-sm font-extrabold">
          <span className="flex size-7 items-center justify-center rounded-lg bg-brand-gradient text-primary-foreground">
            <BachaoMark size={16} />
          </span>
          HealthBridge
        </div>
        <h2 className="font-display text-2xl font-extrabold">Who is using HealthBridge?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {user?.fullName ? `${user.fullName}'s family account.` : "Family account."} Each person
          sees their own health profile, insurance and hospital match.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {familyMembers.map((m) => {
            const active = m.id === activeFamilyId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveFamilyId(m.id)}
                className={`flex flex-col items-center rounded-2xl border-2 p-4 transition ${
                  active
                    ? "border-primary bg-mint shadow-[var(--shadow-card)]"
                    : "border-border bg-card hover:bg-accent/50"
                }`}
              >
                <span
                  className="flex size-14 items-center justify-center rounded-full text-lg font-extrabold text-white"
                  style={{ backgroundColor: m.color }}
                >
                  {initials(m.name)}
                </span>
                <span className="mt-3 text-sm font-extrabold">{m.name.split(" ")[0]}</span>
                <span className="mt-0.5 text-xs text-muted-foreground">{m.relation}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              nameInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
              nameInputRef.current?.focus();
            }}
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-card p-4 transition hover:border-primary hover:bg-mint/40"
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-muted text-foreground">
              <Plus className="size-6" />
            </span>
            <span className="mt-3 text-sm font-extrabold">Add person</span>
            <span className="mt-0.5 text-xs text-muted-foreground">Family member</span>
          </button>
        </div>
      </div>

      {/* Detailed Family Member Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {familyMembers.map((m) => {
          const active = m.id === activeFamilyId;
          return (
            <div
              key={m.id}
              className={`card-surface flex flex-col justify-between p-5 transition ${
                active ? "ring-2 ring-primary" : ""
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-white"
                      style={{ backgroundColor: m.color }}
                    >
                      {initials(m.name)}
                    </span>
                    <div>
                      <p className="font-extrabold">{m.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {m.relation} · {m.age} yrs · {m.bloodGroup}
                      </p>
                    </div>
                  </div>
                  {m.id !== "f1" && (
                    <button
                      type="button"
                      onClick={() => removeFamilyMember(m.id)}
                      aria-label={`Remove ${m.name}`}
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-crit-bg hover:text-crit"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                      m.status === "Stable" ? "bg-ok-bg text-ok" : "bg-warn-bg text-warn"
                    }`}
                  >
                    {m.status}
                  </span>
                  <span className="rounded-full bg-mint px-2.5 py-0.5 text-xs font-bold text-foreground">
                    {m.insurer}
                  </span>
                </div>

                <div className="mt-4 space-y-1 text-xs">
                  <p>
                    <span className="text-muted-foreground">Best hospital now: </span>
                    <strong className="text-foreground">{m.bestHospital}</strong>
                  </p>
                  <p className="text-muted-foreground">Next: {m.nextAppointment}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveFamilyId(m.id)}
                className={`mt-4 w-full rounded-xl py-2 text-xs font-extrabold transition ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "border-2 bg-background hover:bg-accent"
                }`}
              >
                {active ? "Active profile" : "Switch to profile"}
              </button>
            </div>
          );
        })}
      </div>

      {/* Add a family member form */}
      <form
        className="card-surface mt-6 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) {
            setError("Please enter the family member's name.");
            return;
          }
          const ageNum = Number(age);
          if (!Number.isFinite(ageNum) || ageNum < 1 || ageNum > 120) {
            setError("Please enter a valid positive age between 1 and 120.");
            return;
          }
          setError("");
          addFamilyMember({
            name: name.trim(),
            relation,
            age: String(Math.round(ageNum)),
            bloodGroup,
            insurer,
            status: ageNum >= 65 ? "Needs attention" : "Stable",
            bestHospital: hospitals[0]!.name,
            nextAppointment: "Routine checkup · Not scheduled",
          });
          setName("");
          setAge("30");
        }}
      >
        <h2 className="text-lg font-extrabold">Add a family member</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="text-xs font-bold text-muted-foreground uppercase">Name</span>
            <input
              ref={nameInputRef}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Priya Sharma"
              className="mt-1 w-full rounded-xl border-2 bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>

          <label className="block">
            <span className="text-xs font-bold text-muted-foreground uppercase">Relation</span>
            <select
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              className="mt-1 w-full rounded-xl border-2 bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {relations.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-bold text-muted-foreground uppercase">Age</span>
            <input
              type="number"
              min={1}
              max={120}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="mt-1 w-full rounded-xl border-2 bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>

          <label className="block">
            <span className="text-xs font-bold text-muted-foreground uppercase">Blood group</span>
            <select
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="mt-1 w-full rounded-xl border-2 bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {bloodGroups.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-4">
          <label className="min-w-[240px] flex-1">
            <span className="text-xs font-bold text-muted-foreground uppercase">Insurance</span>
            <select
              value={insurer}
              onChange={(e) => setInsurer(e.target.value)}
              className="mt-1 w-full rounded-xl border-2 bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {insurers.map((ins) => (
                <option key={ins}>{ins}</option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            className="rounded-xl bg-primary px-6 py-3 text-sm font-extrabold text-primary-foreground transition hover:brightness-105"
          >
            Add person
          </button>
        </div>

        {error && <p className="mt-3 text-sm font-bold text-crit">{error}</p>}
      </form>
    </AppShell>
  );
}
