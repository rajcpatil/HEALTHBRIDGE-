import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { hospitals as staticHospitals, type Hospital } from "./health-data";
import { healthApi } from "./api-client";

export type UserProfile = {
  fullName: string;
  email: string;
  phone: string;
  age: string;
  bloodGroup: string;
  aadhaar: string;
  city: string;
  emergencyContact: string;
  insurer: string;
  policyNumber: string;
  conditions: string;
};

export type Booking = {
  id: string;
  hospitalId: string;
  ambulanceType: string;
  etaMin: number;
  bookedAt: number;
  pickup: string;
};

export type Alert = {
  id: string;
  kind: "alert" | "notification" | "update";
  title: string;
  body: string;
  time: string;
};

export type Theme = "light" | "dark";
export type FontScaleMode = "auto" | "standard" | "comfortable" | "large";
export type AuthRole = "patient" | "admin" | null;

export type FamilyMember = {
  id: string;
  name: string;
  relation: string;
  age: string;
  bloodGroup: string;
  insurer: string;
  status: "Stable" | "Needs attention";
  bestHospital: string;
  nextAppointment: string;
  color: string;
};

export function getAgeFontSizePx(ageRaw?: string): { px: number; tier: string } {
  const age = Number.parseInt(ageRaw ?? "", 10);
  if (!Number.isFinite(age) || age <= 0 || age < 45) {
    return { px: 16, tier: "Standard" };
  }
  if (age < 60) {
    return { px: 17.5, tier: "Comfortable" };
  }
  if (age < 75) {
    return { px: 19, tier: "Senior" };
  }
  return { px: 21, tier: "Extra Large" };
}

const FONT_MODE_ORDER: FontScaleMode[] = ["auto", "standard", "comfortable", "large"];

type State = {
  user: UserProfile | null;
  authRole: AuthRole;
  authReady: boolean;
  signInAsAdmin: () => void;
  signOut: () => void;
  selectedHospitalId: string;
  radiusKm: number;
  booking: Booking | null;
  alerts: Alert[];
  theme: Theme;
  toggleTheme: () => void;
  fontScaleMode: FontScaleMode;
  activeFontPx: number;
  activeFontLabel: string;
  cycleFontScaleMode: () => void;
  setUser: (u: UserProfile | null) => void;
  setSelectedHospitalId: (id: string) => void;
  setRadiusKm: (km: number) => void;
  bookAmbulance: (b: Omit<Booking, "id" | "bookedAt">) => void;
  cancelBooking: () => void;
  pushAlert: (a: Omit<Alert, "id" | "time">) => void;
  familyMembers: FamilyMember[];
  activeFamilyId: string;
  activeFamilyMember: FamilyMember | undefined;
  setActiveFamilyId: (id: string) => void;
  addFamilyMember: (m: Omit<FamilyMember, "id" | "color">) => void;
  removeFamilyMember: (id: string) => void;
  hospital: Hospital;
  hospitalsList: Hospital[];
  inRadius: Hospital[];
  loadingHospitals: boolean;
  apiError: string | null;
  liveConnected: boolean;
};

const Ctx = createContext<State | null>(null);

const seedAlerts: Alert[] = [
  {
    id: "a1",
    kind: "alert",
    title: "ICU nearly full at City General",
    body: "Only 2 ICU beds left. Lakeview Community has 6 free, 5 km away.",
    time: "2 min ago",
  },
  {
    id: "a2",
    kind: "update",
    title: "Operation theatre freed up",
    body: "St. Jude Medical Centre has released 1 theatre for emergency cases.",
    time: "18 min ago",
  },
  {
    id: "a3",
    kind: "notification",
    title: "Insurance pre-auth approved",
    body: "Your Star Health pre-authorisation is valid at City General Hospital.",
    time: "1 hr ago",
  },
];

const FAMILY_COLORS = ["#0d9488", "#7c3aed", "#c2410c", "#2563eb", "#db2777", "#059669"];

const seedFamily: FamilyMember[] = [
  {
    id: "f1",
    name: "Rakesh Sharma",
    relation: "You (account holder)",
    age: "48",
    bloodGroup: "O+",
    insurer: "Star Health",
    status: "Stable",
    bestHospital: "City General Hospital",
    nextAppointment: "Follow-up, 18 Dec, 11:30",
    color: "#0d9488",
  },
  {
    id: "f2",
    name: "Sunita Sharma",
    relation: "Spouse",
    age: "45",
    bloodGroup: "A+",
    insurer: "Star Health",
    status: "Stable",
    bestHospital: "City General Hospital",
    nextAppointment: "HbA1c test, 12 Dec, 08:00",
    color: "#7c3aed",
  },
  {
    id: "f3",
    name: "Aarav Sharma",
    relation: "Son",
    age: "17",
    bloodGroup: "O+",
    insurer: "Star Health",
    status: "Stable",
    bestHospital: "City General Hospital",
    nextAppointment: "Lung function test, 22 Dec, 10:00",
    color: "#c2410c",
  },
  {
    id: "f4",
    name: "Kamla Sharma",
    relation: "Mother",
    age: "72",
    bloodGroup: "B+",
    insurer: "Care Health",
    status: "Needs attention",
    bestHospital: "St. Jude Medical Centre",
    nextAppointment: "Dialysis, Tue and Fri, 07:00",
    color: "#2563eb",
  },
];

type ApiBedRow = {
  general_total?: number;
  general_available?: number;
  icu_total?: number;
  icu_available?: number;
  emergency_total?: number;
  emergency_available?: number;
};

type ApiEquipRow = {
  ventilator_available?: number;
  oxygen_unit_available?: number;
  dialysis_available?: number;
  operation_theatre_available?: number;
};

type ApiDoctorRow = {
  doctor_name?: string;
  speciality?: string;
  availability_status?: string;
};

type ApiInsRow = {
  acceptance_status?: string;
  insurance_providers?: { provider_name?: string };
};

type ApiHospitalRow = {
  id?: string;
  hospital_name?: string;
  city?: string;
  contact_number?: string;
  distance_km?: number;
  latitude?: number;
  longitude?: number;
  maps?: {
    directionsUrl?: string;
    embedUrl?: string;
  };
  bed_availability?: ApiBedRow | ApiBedRow[];
  equipment_availability?: ApiEquipRow | ApiEquipRow[];
  doctors?: ApiDoctorRow[];
  hospital_insurance?: ApiInsRow[];
};

function mapApiHospital(raw: ApiHospitalRow, index: number): Hospital {
  const bedsRaw = Array.isArray(raw.bed_availability)
    ? raw.bed_availability[0]
    : raw.bed_availability;
  const eqRaw = Array.isArray(raw.equipment_availability)
    ? raw.equipment_availability[0]
    : raw.equipment_availability;
  const docsRaw = Array.isArray(raw.doctors) ? raw.doctors : [];
  const insRaw = Array.isArray(raw.hospital_insurance) ? raw.hospital_insurance : [];

  const fallback = staticHospitals[index] ?? staticHospitals[0]!;
  const distanceKm =
    typeof raw.distance_km === "number" ? raw.distance_km : fallback.distanceKm;

  const ventAvail = eqRaw?.ventilator_available ?? 0;
  const oxyAvail = eqRaw?.oxygen_unit_available ?? 0;
  const dialAvail = eqRaw?.dialysis_available ?? 0;
  const otAvail = eqRaw?.operation_theatre_available ?? 0;

  return {
    id: String(raw.id || fallback.id),
    name: String(raw.hospital_name || fallback.name),
    distanceKm: Math.round(distanceKm * 10) / 10,
    area: String(raw.city || fallback.area),
    phone: String(raw.contact_number || fallback.phone),
    receptionistPhone: String(raw.contact_number || fallback.receptionistPhone),
    driverName: fallback.driverName,
    driverPhone: fallback.driverPhone,
    ambulanceEtaMin: Math.max(4, Math.round(distanceKm * 2.5)),
    latitude: typeof raw.latitude === "number" ? raw.latitude : fallback.latitude,
    longitude: typeof raw.longitude === "number" ? raw.longitude : fallback.longitude,
    mapsEmbedUrl: raw.maps?.embedUrl,
    mapsDirectionsUrl: raw.maps?.directionsUrl,
    beds: bedsRaw
      ? [
          {
            label: "ICU",
            available: bedsRaw.icu_available ?? 0,
            total: bedsRaw.icu_total ?? 0,
            priceRange: "₹9,500 – ₹14,000 / day",
          },
          {
            label: "General Ward",
            available: bedsRaw.general_available ?? 0,
            total: bedsRaw.general_total ?? 0,
            priceRange: "₹1,200 – ₹2,400 / day",
          },
          {
            label: "Emergency Bay",
            available: bedsRaw.emergency_available ?? 0,
            total: bedsRaw.emergency_total ?? 0,
            priceRange: "₹2,500 – ₹4,000 / day",
          },
        ]
      : fallback.beds,
    instruments: eqRaw
      ? [
          {
            name: "Ventilators",
            status: ventAvail > 2 ? "ok" : ventAvail > 0 ? "warn" : "crit",
            text: ventAvail > 0 ? `${ventAvail} available` : "None available",
            treatments: ["Respiratory failure", "Post-op critical care"],
          },
          {
            name: "Oxygen Units",
            status: oxyAvail > 5 ? "ok" : oxyAvail > 0 ? "warn" : "crit",
            text: oxyAvail > 0 ? `${oxyAvail} available` : "None available",
            treatments: ["Breathlessness", "Cardiac emergency"],
          },
          {
            name: "Dialysis Machines",
            status: dialAvail > 1 ? "ok" : dialAvail > 0 ? "warn" : "crit",
            text: dialAvail > 0 ? `${dialAvail} available` : "None available",
            treatments: ["Kidney failure"],
          },
          {
            name: "Operation Theatres",
            status: otAvail > 1 ? "ok" : otAvail > 0 ? "warn" : "crit",
            text: otAvail > 0 ? `${otAvail} available` : "All in use",
            treatments: ["Trauma surgery", "Appendicitis", "C-section"],
          },
        ]
      : fallback.instruments,
    doctors: docsRaw.length
      ? docsRaw.map((d) => ({
          name: d.doctor_name || "Doctor",
          specialty: d.speciality || "General",
          status:
            d.availability_status === "on_duty"
              ? "ok"
              : d.availability_status === "on_call"
                ? "warn"
                : "crit",
          text:
            d.availability_status === "on_duty"
              ? "Available"
              : d.availability_status === "on_call"
                ? "On call"
                : d.availability_status === "in_surgery"
                  ? "In surgery"
                  : "Off duty",
        }))
      : fallback.doctors,
    insurers: insRaw.length
      ? insRaw.map((hi) => {
          const prov = hi.insurance_providers;
          return {
            insurer: prov?.provider_name || "Insurer",
            cashless: hi.acceptance_status === "cashless",
            coveragePct: hi.acceptance_status === "cashless" ? 85 : 70,
            roomCapPerDay: 10000,
            claimTimeHrs: hi.acceptance_status === "cashless" ? 4 : 48,
            note: "Hospital accepts insurer; policy coverage must be verified with hospital desk.",
          };
        })
      : fallback.insurers,
  };
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<UserProfile | null>(null);
  const [authRole, setAuthRole] = useState<AuthRole>(null);
  const [authReady, setAuthReady] = useState(false);
  const [hospitalsList, setHospitalsList] = useState<Hospital[]>(staticHospitals);
  const [loadingHospitals, setLoadingHospitals] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);
  const [selectedHospitalId, setSelectedHospitalId] = useState(staticHospitals[0]!.id);
  const [radiusKm, setRadiusKm] = useState(10);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>(seedAlerts);
  const [theme, setTheme] = useState<Theme>("light");
  const [fontScaleMode, setFontScaleMode] = useState<FontScaleMode>("auto");
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>(seedFamily);
  const [activeFamilyId, setActiveFamilyIdState] = useState<string>("f1");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("hb.user");
      if (raw) setUserState(JSON.parse(raw) as UserProfile);
      const savedRole = localStorage.getItem("hb.role");
      if (savedRole === "patient" || savedRole === "admin") {
        setAuthRole(savedRole);
      } else if (raw) {
        setAuthRole("patient");
      }
      const savedTheme = localStorage.getItem("hb.theme");
      if (savedTheme === "dark" || savedTheme === "light") {
        setTheme(savedTheme);
      } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
        setTheme("dark");
      }
      const savedFontMode = localStorage.getItem("hb.fontMode") as FontScaleMode | null;
      if (savedFontMode && FONT_MODE_ORDER.includes(savedFontMode)) {
        setFontScaleMode(savedFontMode);
      }
      const savedFamily = localStorage.getItem("hb.family");
      if (savedFamily) setFamilyMembers(JSON.parse(savedFamily) as FamilyMember[]);
      const savedActiveFam = localStorage.getItem("hb.activeFamilyId");
      if (savedActiveFam) setActiveFamilyIdState(savedActiveFam);
    } catch {
      /* ignore */
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadingHospitals(true);
    healthApi
      .nearbyHospitals({ latitude: 18.5308, longitude: 73.8475, radius: 50 })
      .then((res) => {
        if (cancelled) return;
        const rows = (res.hospitals || []) as ApiHospitalRow[];
        if (rows.length > 0) {
          const mapped = rows.map(mapApiHospital);
          setHospitalsList(mapped);
          setSelectedHospitalId((prev) =>
            mapped.some((h) => h.id === prev) ? prev : mapped[0]!.id,
          );
          setLiveConnected(true);
          setApiError(null);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLiveConnected(false);
        setApiError(err instanceof Error ? err.message : "Failed to reach backend API");
      })
      .finally(() => {
        if (!cancelled) setLoadingHospitals(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem("hb.theme", theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const activeFamilyMember = useMemo(
    () => familyMembers.find((m) => m.id === activeFamilyId) ?? familyMembers[0],
    [familyMembers, activeFamilyId],
  );

  const { px: activeFontPx, label: activeFontLabel } = useMemo(() => {
    if (fontScaleMode === "standard") return { px: 16, label: "Standard" };
    if (fontScaleMode === "comfortable") return { px: 17.5, label: "Medium" };
    if (fontScaleMode === "large") return { px: 20, label: "Large" };
    const effectiveAge = activeFamilyMember?.age || user?.age;
    const agePreset = getAgeFontSizePx(effectiveAge);
    return {
      px: agePreset.px,
      label: effectiveAge ? `Auto · ${agePreset.tier}` : "Auto (Age)",
    };
  }, [fontScaleMode, activeFamilyMember?.age, user?.age]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${activeFontPx}px`;
    try {
      localStorage.setItem("hb.fontMode", fontScaleMode);
    } catch {
      /* ignore */
    }
  }, [activeFontPx, fontScaleMode]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const cycleFontScaleMode = useCallback(() => {
    setFontScaleMode((prev) => {
      const idx = FONT_MODE_ORDER.indexOf(prev);
      return FONT_MODE_ORDER[(idx + 1) % FONT_MODE_ORDER.length]!;
    });
  }, []);

  const setUser = useCallback((u: UserProfile | null) => {
    setUserState(u);
    try {
      if (u) {
        localStorage.setItem("hb.user", JSON.stringify(u));
        localStorage.setItem("hb.role", "patient");
        setAuthRole("patient");
      } else {
        localStorage.removeItem("hb.user");
        localStorage.removeItem("hb.role");
        setAuthRole(null);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const signInAsAdmin = useCallback(() => {
    setAuthRole("admin");
    try {
      localStorage.setItem("hb.role", "admin");
      localStorage.removeItem("hb.adminProfileCompleted");
    } catch {
      /* ignore */
    }
  }, []);

  const signOut = useCallback(() => {
    setAuthRole(null);
    try {
      localStorage.removeItem("hb.role");
    } catch {
      /* ignore */
    }
  }, []);

  const pushAlert = useCallback((a: Omit<Alert, "id" | "time">) => {
    setAlerts((prev) => [
      { ...a, id: Math.random().toString(36).slice(2), time: "just now" },
      ...prev,
    ]);
  }, []);

  const bookAmbulance = useCallback(
    (b: Omit<Booking, "id" | "bookedAt">) => {
      setBooking({ ...b, id: Math.random().toString(36).slice(2), bookedAt: Date.now() });
      const h = hospitalsList.find((x) => x.id === b.hospitalId);
      pushAlert({
        kind: "alert",
        title: "Ambulance dispatched",
        body: `${b.ambulanceType} on the way to ${b.pickup}. ETA ${b.etaMin} min · ${h?.name ?? ""}.`,
      });
    },
    [hospitalsList, pushAlert],
  );

  const cancelBooking = useCallback(() => setBooking(null), []);

  const hospital = useMemo(
    () => hospitalsList.find((h) => h.id === selectedHospitalId) ?? (hospitalsList[0] as Hospital),
    [hospitalsList, selectedHospitalId],
  );

  const inRadius = useMemo(
    () => hospitalsList.filter((h) => h.distanceKm <= radiusKm),
    [hospitalsList, radiusKm],
  );

  const setActiveFamilyId = useCallback((id: string) => {
    setActiveFamilyIdState(id);
    try {
      localStorage.setItem("hb.activeFamilyId", id);
    } catch {
      /* ignore */
    }
  }, []);

  const addFamilyMember = useCallback((m: Omit<FamilyMember, "id" | "color">) => {
    setFamilyMembers((prev) => {
      const next: FamilyMember[] = [
        ...prev,
        {
          ...m,
          id: `f_${Date.now()}`,
          color: FAMILY_COLORS[prev.length % FAMILY_COLORS.length]!,
        },
      ];
      try {
        localStorage.setItem("hb.family", JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const removeFamilyMember = useCallback((id: string) => {
    setFamilyMembers((prev) => {
      const next = prev.filter((m) => m.id !== id);
      try {
        localStorage.setItem("hb.family", JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const value: State = {
    user,
    authRole,
    authReady,
    signInAsAdmin,
    signOut,
    selectedHospitalId,
    radiusKm,
    booking,
    alerts,
    theme,
    toggleTheme,
    fontScaleMode,
    activeFontPx,
    activeFontLabel,
    cycleFontScaleMode,
    setUser,
    setSelectedHospitalId,
    setRadiusKm,
    bookAmbulance,
    cancelBooking,
    pushAlert,
    familyMembers,
    activeFamilyId,
    activeFamilyMember,
    setActiveFamilyId,
    addFamilyMember,
    removeFamilyMember,
    hospital,
    hospitalsList,
    inRadius,
    loadingHospitals,
    apiError,
    liveConnected,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used inside AppStoreProvider");
  return ctx;
}
