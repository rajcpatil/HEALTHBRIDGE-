import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Mic, MicOff, PhoneCall, Send, X } from "lucide-react";
import { BachaoMark } from "@/components/brand";
import { useVoice, speak } from "@/lib/use-voice";
import { useApp } from "@/lib/app-store";
import { healthApi } from "@/lib/api-client";
import { ambulanceTypes } from "@/lib/health-data";

type HospitalSuggestion = {
  id: string;
  hospital_name: string;
  distance_km?: number | null | undefined;
  match_reasons?: string[] | undefined;
  emergency_contact?: string | undefined;
};

type Line = {
  from: "bot" | "you";
  text: string;
  isEmergency?: boolean;
  hospitals?: HospitalSuggestion[];
};

const HELP = [
  '"Chest pain, need ICU" · "Dialysis nearby"',
  '"Open beds" · "Book ambulance"',
  '"Set radius 10 km" · "Switch to Lakeview"',
];

export function BachaoBot() {
  const [open, setOpen] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [log, setLog] = useState<Line[]>([
    {
      from: "bot",
      text: "Namaste, I am Bachao Bot. Ask about symptoms, ICU beds, equipment, insurance, or say an app command.",
    },
  ]);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();
  const app = useApp();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [log, thinking, open]);

  const respond = (
    text: string,
    opts?: { isEmergency?: boolean; hospitals?: HospitalSuggestion[]; speakText?: string },
  ) => {
    setLog((l) => [
      ...l,
      {
        from: "bot",
        text,
        ...(opts?.isEmergency ? { isEmergency: true } : {}),
        ...(opts?.hospitals?.length ? { hospitals: opts.hospitals } : {}),
      },
    ]);
    speak(opts?.speakText ?? text);
  };

  const handle = async (raw: string) => {
    const q = raw.toLowerCase().trim();
    if (!q) return;
    setLog((l) => [...l, { from: "you", text: raw }]);

    // 1. Instant local app navigation & dispatch commands
    const radius = q.match(/radius\s*(?:to\s*)?(\d+)/);
    if (radius?.[1]) {
      app.setRadiusKm(Number(radius[1]));
      return respond(`Radius set to ${radius[1]} kilometres.`);
    }

    const hosp = app.hospitalsList.find((h) =>
      q.includes(h.name.split(" ")[0]!.toLowerCase()),
    );
    if (hosp && (q.includes("switch") || q.includes("select") || q.includes("open"))) {
      app.setSelectedHospitalId(hosp.id);
      return respond(`Switched to ${hosp.name}.`);
    }

    if (q.includes("cancel") && q.includes("ambulance")) {
      app.cancelBooking();
      return respond("Ambulance dispatch cancelled.");
    }

    if (/^(book|dispatch|send|call)\b.*\bambulance\b/.test(q) || q === "ambulance") {
      navigate({ to: "/ambulance" });
      app.bookAmbulance({
        hospitalId: app.hospital.id,
        ambulanceType: ambulanceTypes[1]!.label,
        etaMin: app.hospital.ambulanceEtaMin,
        pickup: app.user?.city ? `${app.user.city} — current location` : "Current location",
      });
      return respond(
        `Advanced Life Support ambulance booked to ${app.hospital.name}. Arriving in about ${app.hospital.ambulanceEtaMin} minutes.`,
      );
    }

    if (q === "open beds" || q === "show beds" || q === "beds") {
      navigate({ to: "/beds" });
      const icu = app.hospital.beds.find((b) => b.label === "ICU");
      return respond(`Opening beds. ${icu?.available ?? 0} ICU beds free at ${app.hospital.name}.`);
    }
    if (q === "show instruments" || q === "open instruments" || q === "instruments" || q === "equipment") {
      navigate({ to: "/instruments" });
      return respond("Showing instrument availability.");
    }
    if (q === "insurance" || q === "open insurance" || q === "check insurance") {
      navigate({ to: "/insurance" });
      return respond("Opening insurance checker.");
    }
    if (q === "profile" || q === "open profile" || q === "health card") {
      navigate({ to: "/profile" });
      return respond("Here is your profile status.");
    }
    if (q === "help" || q === "open help" || q === "support") {
      navigate({ to: "/help" });
      return respond("Opening the help centre.");
    }
    if (q === "home" || q === "overview" || q === "dashboard") {
      navigate({ to: "/" });
      return respond("Back to the overview.");
    }

    // 2. Natural language / medical / hospital search via live backend (Gemini + Supabase)
    setThinking(true);
    try {
      const res = await healthApi.bachaoChat({
        message: raw,
        latitude: 18.5308,
        longitude: 73.8475,
        radius: Math.max(app.radiusKm, 25),
        ...(app.user?.insurer ? { preferred_insurer: app.user.insurer } : {}),
      });

      const paragraphs = res.reply.split(/\n\n+/).filter(Boolean);
      const speechSummary = paragraphs.slice(0, 2).join(" ");

      respond(res.reply, {
        isEmergency: res.is_emergency,
        hospitals: res.hospitals.slice(0, 3),
        speakText: speechSummary || res.reply,
      });
    } catch {
      // Graceful local fallback if backend is unreachable
      const fallbackTop = app.inRadius[0] ?? app.hospital;
      const icu = fallbackTop.beds.find((b) => b.label === "ICU");
      const emergencyLike = /(chest|heart|breath|stroke|bleed|emergency|108|accident)/i.test(q);
      respond(
        emergencyLike
          ? `Call 108 immediately if this is an emergency. Nearest option: ${fallbackTop.name} (${fallbackTop.distanceKm} km, ICU ${icu?.available ?? 0}/${icu?.total ?? 0} free).`
          : `Backend is waking up — nearest hospital is ${fallbackTop.name} (${fallbackTop.distanceKm} km, ICU ${icu?.available ?? 0}/${icu?.total ?? 0} free).`,
        { isEmergency: emergencyLike },
      );
    } finally {
      setThinking(false);
    }
  };

  const voice = useVoice((text) => {
    void handle(text);
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open Bachao Bot voice assistant"
        className={`fixed right-5 bottom-5 z-40 flex size-14 items-center justify-center rounded-full bg-brand-gradient text-primary-foreground shadow-[var(--shadow-glow)] transition hover:brightness-110 ${voice.listening ? "mic-active" : ""}`}
      >
        <BachaoMark size={28} />
      </button>

      {open && (
        <div className="fixed right-5 bottom-24 z-40 flex max-h-[72vh] w-[min(370px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border bg-card shadow-[var(--shadow-lift)]">
          <div className="flex items-center gap-3 border-b bg-brand-gradient px-4 py-3 text-primary-foreground">
            <BachaoMark size={22} />
            <div className="flex-1">
              <p className="font-display text-sm font-bold">Bachao Bot</p>
              <p className="text-[11px] opacity-90">AI assistant & voice control</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant">
              <X className="size-4" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-2.5 overflow-y-auto p-4 text-sm">
            {log.map((l, i) => (
              <div key={i} className="space-y-1.5">
                <p
                  className={
                    l.from === "bot"
                      ? `whitespace-pre-line rounded-xl rounded-tl-sm px-3 py-2 ${l.isEmergency ? "border border-coral/40 bg-crit-bg text-foreground" : "bg-mint"}`
                      : "ml-8 rounded-xl rounded-tr-sm bg-primary px-3 py-2 text-primary-foreground"
                  }
                >
                  {l.text}
                </p>
                {l.isEmergency && (
                  <a
                    href="tel:108"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-coral px-3 py-1.5 text-xs font-extrabold text-primary-foreground"
                  >
                    <PhoneCall className="size-3.5" /> Call 108 Now
                  </a>
                )}
                {l.hospitals && l.hospitals.length > 0 && (
                  <div className="space-y-1.5">
                    {l.hospitals.map((h) => (
                      <div
                        key={h.id}
                        className="flex items-center justify-between gap-2 rounded-xl border bg-background px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold">{h.hospital_name}</p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {typeof h.distance_km === "number" ? `${h.distance_km} km · ` : ""}
                            {h.match_reasons?.slice(0, 2).join(" · ") || "Verified"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            app.setSelectedHospitalId(h.id);
                            navigate({ to: "/beds" });
                          }}
                          className="shrink-0 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground"
                        >
                          View
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {thinking && (
              <p className="w-fit rounded-xl rounded-tl-sm bg-mint px-3 py-2 text-xs text-muted-foreground">
                Checking live hospitals…
              </p>
            )}
            {voice.transcript && (
              <p className="ml-8 rounded-xl bg-secondary px-3 py-2 text-muted-foreground italic">
                {voice.transcript}
              </p>
            )}
          </div>

          <div className="border-t p-3">
            {!voice.supported && (
              <p className="mb-2 text-xs text-muted-foreground">
                Voice input is not supported in this browser — type a message instead.
              </p>
            )}
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const input = e.currentTarget.elements.namedItem("cmd") as HTMLInputElement;
                if (input.value.trim()) {
                  void handle(input.value.trim());
                  input.value = "";
                }
              }}
            >
              <button
                type="button"
                onClick={voice.toggle}
                aria-label={voice.listening ? "Stop listening" : "Start voice command"}
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${voice.listening ? "mic-active bg-coral text-primary-foreground" : "bg-mint text-primary"}`}
              >
                {voice.listening ? <MicOff className="size-5" /> : <Mic className="size-5" />}
              </button>
              <input
                name="cmd"
                placeholder="Ask symptoms, beds, or command…"
                className="min-w-0 flex-1 rounded-xl border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"
              >
                <Send className="size-4" />
              </button>
            </form>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              {HELP.join(" · ")}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
