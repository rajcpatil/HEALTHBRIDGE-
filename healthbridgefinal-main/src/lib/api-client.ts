const API_BASE =
  (typeof import.meta !== "undefined" && import.meta.env?.["VITE_API_BASE_URL"]) ||
  "http://localhost:4000/api";

const TOKEN_KEY = "hb.accessToken";

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => null);

  if (res.status === 401) {
    setAuthToken(null);
  }

  if (!res.ok || !payload?.ok) {
    throw new ApiError(
      payload?.error?.message || `Request failed with status ${res.status}`,
      res.status,
    );
  }

  return payload.data as T;
}

export const healthApi = {
  health: () => apiRequest<{ status: string; supabase_configured: boolean }>("/health"),
  nearbyHospitals: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== "") qs.set(k, String(v));
    }
    return apiRequest<{ count: number; hospitals: unknown[] }>(`/hospitals/nearby?${qs.toString()}`);
  },
  hospitalAvailability: (id: string) => apiRequest<unknown>(`/hospitals/${id}/availability`),
  bachaoChat: (body: {
    message: string;
    language?: "en" | "hi" | "mr";
    latitude?: number;
    longitude?: number;
    radius?: number;
    preferred_insurer?: string;
  }) =>
    apiRequest<{
      mode?: "gemini" | "rules";
      language: string;
      is_emergency: boolean;
      reply: string;
      hospitals: Array<{
        id: string;
        hospital_name: string;
        address?: string;
        distance_km?: number | null;
        match_reasons?: string[];
        emergency_contact?: string;
        maps?: { directionsUrl?: string; embedUrl?: string };
      }>;
    }>("/bachao/chat", { method: "POST", body: JSON.stringify(body) }),
  createEmergencyRequest: (body: {
    required_speciality?: string;
    required_bed_type?: "General" | "ICU" | "Emergency";
    required_equipment?: string;
    patient_location: { latitude: number; longitude: number; address?: string };
    selected_hospital_id?: string;
  }) =>
    apiRequest<unknown>("/emergency-requests", {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

/**
 * Free ₹0 Google Maps directions URL using coordinates.
 */
export function buildFreeDirectionsUrl(
  destLat: number,
  destLng: number,
  originLat?: number,
  originLng?: number,
) {
  const origin =
    originLat !== undefined && originLng !== undefined
      ? `&origin=${originLat},${originLng}`
      : "";
  return `https://www.google.com/maps/dir/?api=1${origin}&destination=${destLat},${destLng}&travelmode=driving`;
}
