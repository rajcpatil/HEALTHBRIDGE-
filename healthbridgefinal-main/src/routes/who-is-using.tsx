import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { useApp } from "@/lib/app-store";
import { hospitals } from "@/lib/health-data";

export const Route = createFileRoute("/who-is-using")({
  head: () => ({
    meta: [
      { title: "Who is using HealthBridge?" },
      {
        name: "description",
        content: "Select your family profile to view your personal health card, insurance and hospital match.",
      },
    ],
  }),
  component: WhoIsUsingPage,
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

function WhoIsUsingPage() {
  const {
    user,
    authRole,
    authReady,
    signOut,
    familyMembers,
    setActiveFamilyId,
    addFamilyMember,
  } = useApp();
  const navigate = useNavigate();

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("Spouse");
  const [age, setAge] = useState("30");
  const [bloodGroup, setBloodGroup] = useState("A+");
  const [insurer, setInsurer] = useState(insurers[0]!);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authReady && authRole !== "patient") {
      navigate({ to: "/login" });
    }
  }, [authReady, authRole, navigate]);

  if (!authReady || authRole !== "patient") return null;

  const lastName = user?.fullName?.trim().split(/\s+/).slice(-1)[0] || "Sharma";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0d1b1e] px-5 py-10 text-[#f1f5f9]">
      <div className="w-full max-w-3xl text-center">
        {/* Top brand mark */}
        <div className="mb-4 inline-flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-[#2ec4b6] text-lg font-black text-[#082022]">
            +
          </span>
          <span className="font-display text-base font-extrabold tracking-tight text-white">
            HealthBridge
          </span>
        </div>

        <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
          Who is using HealthBridge?
        </h1>
        <p className="mt-1.5 text-sm text-[#94a3b8]">
          {lastName} family account. Each person sees their own health profile, insurance and
          hospital match.
        </p>

        {/* Netflix-style profile cards */}
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {familyMembers.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setActiveFamilyId(m.id);
                navigate({ to: "/" });
              }}
              className="group flex flex-col items-center rounded-2xl border border-[#22363b] bg-[#132428] px-4 py-6 transition hover:-translate-y-0.5 hover:border-[#2ec4b6] hover:bg-[#172d32]"
            >
              <span
                className="flex size-16 items-center justify-center rounded-full text-xl font-extrabold text-white shadow-md transition group-hover:scale-105"
                style={{ backgroundColor: m.color }}
              >
                {initials(m.name)}
              </span>
              <span className="mt-4 text-sm font-extrabold text-white">
                {m.name.split(" ")[0]}
              </span>
              <span className="mt-0.5 text-xs text-[#94a3b8]">{m.relation}</span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              setShowAdd(true);
              setError("");
            }}
            className="group flex flex-col items-center justify-center rounded-2xl border border-[#22363b] bg-[#132428] px-4 py-6 transition hover:-translate-y-0.5 hover:border-[#2ec4b6] hover:bg-[#172d32]"
          >
            <span className="flex size-16 items-center justify-center rounded-full bg-[#1e3237] text-[#cbd5e1] transition group-hover:scale-105 group-hover:text-white">
              <Plus className="size-6" />
            </span>
            <span className="mt-4 text-sm font-extrabold text-white">Add person</span>
            <span className="mt-0.5 text-xs text-[#94a3b8]">Family member</span>
          </button>
        </div>

        {/* Sign out of family account */}
        <div className="mt-8">
          <button
            type="button"
            onClick={() => {
              signOut();
              navigate({ to: "/login" });
            }}
            className="rounded-xl border border-[#2c444a] bg-transparent px-5 py-2.5 text-xs font-bold text-[#e2e8f0] transition hover:border-[#4b6b73] hover:bg-[#132428]"
          >
            Sign out of family account
          </button>
        </div>
      </div>

      {/* Add Person Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            className="w-full max-w-md rounded-2xl border border-[#22363b] bg-[#132428] p-6 text-left text-white shadow-2xl"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) {
                setError("Please enter a name.");
                return;
              }
              const ageNum = Number(age);
              if (!Number.isFinite(ageNum) || ageNum < 1 || ageNum > 120) {
                setError("Please enter a valid positive age between 1 and 120.");
                return;
              }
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
              setShowAdd(false);
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold">Add family member</h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-lg p-1 text-[#94a3b8] hover:bg-[#1e3237] hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <label className="block">
                <span className="text-xs font-bold text-[#94a3b8] uppercase">Name</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="mt-1 w-full rounded-xl border border-[#2c444a] bg-[#0d1b1e] px-3 py-2.5 text-white outline-none focus:border-[#2ec4b6]"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-bold text-[#94a3b8] uppercase">Relation</span>
                  <select
                    value={relation}
                    onChange={(e) => setRelation(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#2c444a] bg-[#0d1b1e] px-3 py-2.5 text-white outline-none focus:border-[#2ec4b6]"
                  >
                    {relations.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-[#94a3b8] uppercase">Age</span>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#2c444a] bg-[#0d1b1e] px-3 py-2.5 text-white outline-none focus:border-[#2ec4b6]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-bold text-[#94a3b8] uppercase">Blood group</span>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#2c444a] bg-[#0d1b1e] px-3 py-2.5 text-white outline-none focus:border-[#2ec4b6]"
                  >
                    {bloodGroups.map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-[#94a3b8] uppercase">Insurance</span>
                  <select
                    value={insurer}
                    onChange={(e) => setInsurer(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#2c444a] bg-[#0d1b1e] px-3 py-2.5 text-white outline-none focus:border-[#2ec4b6]"
                  >
                    {insurers.map((ins) => (
                      <option key={ins}>{ins}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {error && <p className="mt-3 text-xs font-bold text-rose-400">{error}</p>}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-xl border border-[#2c444a] px-4 py-2 text-xs font-bold text-[#cbd5e1]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#2ec4b6] px-5 py-2 text-xs font-extrabold text-[#082022]"
              >
                Add person
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
