import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search, X } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { StatusPill } from "@/components/brand";
import { useApp } from "@/lib/app-store";
import { treatments } from "@/lib/health-data";

export const Route = createFileRoute("/instruments")({
  head: () => ({
    meta: [
      { title: "Instrument & Equipment Availability — HealthBridge" },
      {
        name: "description",
        content:
          "Check live availability of ventilators, dialysis machines, theatres, cath labs and scanners for a specific treatment at each hospital.",
      },
      { property: "og:title", content: "Instrument & Equipment Availability — HealthBridge" },
      {
        property: "og:description",
        content: "Filter hospital equipment by the treatment your patient needs, live.",
      },
    ],
  }),
  component: Instruments,
});

function Instruments() {
  const { hospital } = useApp();
  const [treatment, setTreatment] = useState("All treatments");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const list = hospital.instruments.filter((i) => {
    const matchesTreatment =
      treatment === "All treatments" || i.treatments.includes(treatment);
    if (!matchesTreatment) return false;
    if (!q) return true;
    return (
      i.name.toLowerCase().includes(q) ||
      i.text.toLowerCase().includes(q) ||
      i.treatments.some((t) => t.toLowerCase().includes(q))
    );
  });

  return (
    <AppShell
      title="Instrument availability"
      subtitle={`What ${hospital.name} can actually treat right now, machine by machine.`}
    >
      <div className="card-surface flex flex-wrap items-center gap-3 p-5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search instruments (e.g. ventilator, MRI, dialysis)..."
            aria-label="Search instruments"
            className="w-full rounded-xl border-2 bg-background py-2.5 pr-9 pl-10 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <label className="text-sm font-bold">Treatment needed</label>
        <select
          value={treatment}
          onChange={(e) => setTreatment(e.target.value)}
          className="rounded-xl border-2 bg-background px-3 py-2.5 text-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {["All treatments", ...treatments].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <span className="ml-auto text-sm text-muted-foreground">
          {list.length} matching instruments
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {list.map((i) => (
          <div key={i.name} className="card-surface p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-extrabold">{i.name}</h3>
              <StatusPill status={i.status}>{i.text}</StatusPill>
            </div>
            <p className="mt-3 text-xs font-bold tracking-wide text-muted-foreground uppercase">
              Used for
            </p>
            <div className="mt-1 flex flex-wrap gap-2">
              {i.treatments.map((t) => (
                <span key={t} className="rounded-full bg-mint px-3 py-1 text-xs font-bold">
                  {t}
                </span>
              ))}
            </div>
          </div>
        ))}
        {list.length === 0 && (
          <p className="card-surface p-6 text-sm text-muted-foreground md:col-span-2">
            No matching instruments found{q ? ` for "${query.trim()}"` : ""}
            {treatment !== "All treatments" ? ` under ${treatment}` : ""} at {hospital.name}. Try
            clearing the filter or checking another hospital in your radius.
          </p>
        )}
      </div>
    </AppShell>
  );
}
