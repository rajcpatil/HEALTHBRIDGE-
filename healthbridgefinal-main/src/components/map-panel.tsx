import { ExternalLink, MapPin } from "lucide-react";
import type { Hospital } from "@/lib/health-data";

function buildEmbedUrl(target: Hospital | undefined): string {
  if (target?.mapsEmbedUrl) return target.mapsEmbedUrl;
  if (typeof target?.latitude === "number" && typeof target?.longitude === "number") {
    return `https://maps.google.com/maps?q=${target.latitude},${target.longitude}&z=15&output=embed`;
  }
  const query = encodeURIComponent(`${target?.name ?? "Hospital"}, ${target?.area ?? "Pune"}`);
  return `https://maps.google.com/maps?q=${query}&z=14&output=embed`;
}

function buildDirectionsUrl(target: Hospital | undefined): string {
  if (target?.mapsDirectionsUrl) return target.mapsDirectionsUrl;
  if (typeof target?.latitude === "number" && typeof target?.longitude === "number") {
    return `https://www.google.com/maps/dir/?api=1&destination=${target.latitude},${target.longitude}&travelmode=driving`;
  }
  const query = encodeURIComponent(`${target?.name ?? "Hospital"}, ${target?.area ?? "Pune"}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

/** Real ₹0 Google Maps embed showing the selected hospital + directions link. */
export function MapPanel({
  hospitals,
  activeId,
  ambulanceActive,
  etaMin,
}: {
  hospitals: Hospital[];
  activeId: string;
  ambulanceActive: boolean;
  etaMin?: number | undefined;
}) {
  const target = hospitals.find((h) => h.id === activeId) ?? hospitals[0];
  const embedUrl = buildEmbedUrl(target);
  const directionsUrl = buildDirectionsUrl(target);

  return (
    <div className="relative overflow-hidden rounded-xl border bg-card">
      <div className="relative h-64 w-full bg-muted">
        <iframe
          key={target?.id ?? "map"}
          title={`Google Map — ${target?.name ?? "Hospital"}`}
          src={embedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-full w-full border-0"
          allowFullScreen
        />
        {target && (
          <div className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-lg border bg-card/95 px-2.5 py-1 text-xs font-bold shadow-sm backdrop-blur">
            <MapPin className="size-3.5 text-primary" />
            <span className="max-w-[180px] truncate">{target.name}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-card px-4 py-2 text-xs font-semibold">
        <span className="flex items-center gap-2">
          <span className="live-dot size-2" />
          {ambulanceActive ? `Ambulance arriving in ~${etaMin} min` : "Google Maps · Live location"}
        </span>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
        >
          Directions <ExternalLink className="size-3" />
        </a>
      </div>
    </div>
  );
}
