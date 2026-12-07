import { env } from "../config/env.js";
import { rankHospitals } from "./matching.service.js";

const EMERGENCY_KEYWORDS = [
  "chest pain",
  "heart attack",
  "unconscious",
  "not breathing",
  "breathless",
  "cant breathe",
  "can't breathe",
  "stroke",
  "severe bleeding",
  "bleeding",
  "accident",
  "seizure",
  "choking",
  "emergency",
  "108",
  "सीने में दर्द",
  "बेहोश",
  "हार्ट अटैक",
  "सांस",
  "छातीत दुखणे",
  "saans",
  "sans",
  "khoon",
  "behosh",
];

const LANG_MESSAGES = {
  en: {
    emergencyBanner:
      "POTENTIAL EMERGENCY: Call emergency helpline 108 (or local emergency services) immediately. Do not delay care to continue chatting.",
    disclaimer:
      "Note: Bachao Bot is a navigation assistant, not a doctor. Reconfirm bed availability by calling the hospital before travelling.",
    noHospitals: "No verified hospitals matched your filters in the database right now.",
    foundPrefix: (n) => `Found ${n} verified hospital(s) ranked by suitability and distance:`,
  },
  hi: {
    emergencyBanner:
      "संभावित आपात स्थिति: तुरंत 108 आपातकालीन हेल्पलाइन पर कॉल करें। चैट जारी रखने के लिए इलाज में देरी न करें।",
    disclaimer:
      "नोट: बचाओ बॉट एक सहायता प्रणाली है, डॉक्टर नहीं। जाने से पहले अस्पताल को कॉल करके बेड की पुष्टि करें।",
    noHospitals: "अभी डेटाबेस में आपकी आवश्यकता के अनुसार कोई सत्यापित अस्पताल नहीं मिला।",
    foundPrefix: (n) => `उपयुक्तता और दूरी के आधार पर ${n} सत्यापित अस्पताल मिले:`,
  },
  mr: {
    emergencyBanner:
      "संभाव्य आणीबाणी: कृपया तात्काळ 108 वर कॉल करा. चॅटसाठी उपचारास उशीर करू नका.",
    disclaimer:
      "टीप: बचाओ बॉट ही मदत प्रणाली आहे, डॉक्टर नाही. जाण्यापूर्वी रुग्णालयाशी फोनवर बेडची खात्री करा.",
    noHospitals: "सध्या डेटाबेसमध्ये आपल्या गरजेनुसार कोणतेही सत्यापित रुग्णालय आढळले नाही.",
    foundPrefix: (n) => `योग्यता आणि अंतरानुसार ${n} सत्यापित रुग्णालये सापडली:`,
  },
};

export function detectLanguage(text, requestedLang) {
  if (requestedLang && LANG_MESSAGES[requestedLang]) return requestedLang;
  if (/[\u0900-\u097F]/.test(text)) {
    return text.includes("आहे") || text.includes("कृपया") || text.includes("दुख") ? "mr" : "hi";
  }
  return "en";
}

export function extractRequirements(message) {
  const q = message.toLowerCase();
  const isEmergency = EMERGENCY_KEYWORDS.some((kw) => q.includes(kw));

  let requiredBedType = null;
  if (
    q.includes("icu") ||
    q.includes("critical") ||
    q.includes("heart") ||
    q.includes("chest") ||
    q.includes("stroke") ||
    q.includes("breath") ||
    q.includes("saans") ||
    q.includes("dil")
  ) {
    requiredBedType = "ICU";
  } else if (
    q.includes("emergency") ||
    q.includes("accident") ||
    q.includes("trauma") ||
    q.includes("bleeding") ||
    q.includes("fracture")
  ) {
    requiredBedType = "Emergency";
  } else if (q.includes("general") || q.includes("ward") || q.includes("fever")) {
    requiredBedType = "General";
  }

  let requiredEquipment = null;
  if (q.includes("ventilator")) requiredEquipment = "ventilator";
  else if (q.includes("oxygen") || q.includes("o2") || q.includes("breath")) {
    requiredEquipment = "oxygen";
  } else if (q.includes("dialysis") || q.includes("kidney")) requiredEquipment = "dialysis";
  else if (q.includes("theatre") || q.includes("surgery") || q.includes("ot")) {
    requiredEquipment = "operation theatre";
  }

  let requiredSpeciality = null;
  if (q.includes("cardio") || q.includes("heart") || q.includes("chest") || q.includes("dil")) {
    requiredSpeciality = "Cardiology";
  } else if (q.includes("neuro") || q.includes("stroke") || q.includes("head")) {
    requiredSpeciality = "Neurology";
  } else if (q.includes("ortho") || q.includes("fracture") || q.includes("bone") || q.includes("leg")) {
    requiredSpeciality = "Orthopedics";
  } else if (q.includes("pediatric") || q.includes("child") || q.includes("baby")) {
    requiredSpeciality = "Pediatrics";
  } else if (q.includes("fever") || q.includes("general")) {
    requiredSpeciality = "General Medicine";
  }

  return { isEmergency, requiredBedType, requiredEquipment, requiredSpeciality };
}

function summarizeHospitalForPrompt(h) {
  const beds = Array.isArray(h.bed_availability) ? h.bed_availability[0] : h.bed_availability;
  const equip = Array.isArray(h.equipment_availability)
    ? h.equipment_availability[0]
    : h.equipment_availability;
  const docs = (h.doctors || [])
    .filter((d) => ["on_duty", "on_call"].includes(d.availability_status))
    .map((d) => `${d.doctor_name} (${d.speciality}, ${d.availability_status})`);
  const insurers = (h.hospital_insurance || [])
    .filter((hi) => hi.acceptance_status !== "not_accepted")
    .map((hi) => `${hi.insurance_providers?.provider_name || "Insurer"} (${hi.acceptance_status})`);

  return {
    id: h.id,
    name: h.hospital_name,
    address: h.address,
    city: h.city,
    distance_km: h.distance_km ?? null,
    emergency_contact: h.emergency_contact,
    beds: beds
      ? {
          icu_free: beds.icu_available ?? 0,
          icu_total: beds.icu_total ?? 0,
          emergency_free: beds.emergency_available ?? 0,
          general_free: beds.general_available ?? 0,
        }
      : null,
    equipment: equip
      ? {
          ventilators_free: equip.ventilator_available ?? 0,
          oxygen_free: equip.oxygen_unit_available ?? 0,
          dialysis_free: equip.dialysis_available ?? 0,
          ot_free: equip.operation_theatre_available ?? 0,
        }
      : null,
    doctors_available: docs,
    insurance_accepted: insurers,
  };
}

async function callGemini({ message, languageHint, hospitalsSummary }) {
  if (!env.geminiApiKey) return null;

  const modelCandidates = Array.from(
    new Set([env.geminiModel || "gemini-2.5-flash", "gemini-2.5-flash-lite"]),
  );

  const systemPrompt = [
    "You are Bachao Bot, HealthBridge's emergency hospital navigation assistant in India.",
    "Rules:",
    "1. NEVER invent hospital names, bed counts, phone numbers, or diagnoses. Only cite facts from the provided VERIFIED_HOSPITALS JSON.",
    "2. Never diagnose or prescribe medicine. Keep replies concise (2-4 short sentences) and practical.",
    "3. Reply in the same language as the user ('en' English, 'hi' Hindi, or 'mr' Marathi; use simple English/Hinglish if user wrote Hinglish).",
    "4. If symptoms sound critical (chest pain, heart attack, stroke, breathless, unconscious, severe bleeding, trauma), set is_emergency=true and tell them to call 108 immediately.",
    "5. Output valid JSON matching the exact schema requested.",
  ].join("\n");

  const userPayload = JSON.stringify({
    user_message: message,
    language_hint: languageHint,
    verified_hospitals: hospitalsSummary,
    required_json_schema: {
      language: "en | hi | mr",
      is_emergency: "boolean",
      required_bed_type: "ICU | Emergency | General | null",
      required_equipment: "ventilator | oxygen | dialysis | operation theatre | null",
      required_speciality: "string | null",
      preferred_insurer: "string | null",
      reply: "string (concise helpful answer citing only provided hospital facts)",
    },
  });

  for (const model of modelCandidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPayload }] }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 450,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!res.ok) {
        if (res.status === 404) continue;
        return null;
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) return null;

      const parsed = JSON.parse(rawText);
      if (typeof parsed?.reply === "string" && parsed.reply.trim()) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

/**
 * Hybrid Bachao Bot handler:
 * - Uses deterministic emergency/hospital matching + Supabase data so facts are never hallucinated.
 * - Uses Gemini AI (when GEMINI_API_KEY is configured) for natural language understanding & replies,
 *   with automatic fallback to deterministic multilingual replies if offline or rate-limited.
 */
export async function runBachaoAssistant({
  message,
  language,
  latitude,
  longitude,
  radiusKm = 25,
  preferredInsurer,
  hospitals = [],
}) {
  const fallbackLang = detectLanguage(message, language);
  const extracted = extractRequirements(message);

  // Pre-compute baseline candidate summaries (verified hospitals only) without any patient PII.
  const verifiedBase = rankHospitals(hospitals, {
    latitude,
    longitude,
    radiusKm,
    requiredBedType: extracted.requiredBedType,
    requiredSpeciality: extracted.requiredSpeciality,
    requiredEquipment: extracted.requiredEquipment,
    preferredInsurer,
  });

  const geminiResult = await callGemini({
    message,
    languageHint: fallbackLang,
    hospitalsSummary: verifiedBase.slice(0, 6).map(summarizeHospitalForPrompt),
  });

  const lang =
    geminiResult?.language && LANG_MESSAGES[geminiResult.language]
      ? geminiResult.language
      : fallbackLang;
  const copy = LANG_MESSAGES[lang] || LANG_MESSAGES.en;

  const mergedReqs = {
    isEmergency: Boolean(extracted.isEmergency || geminiResult?.is_emergency),
    requiredBedType: extracted.requiredBedType || geminiResult?.required_bed_type || null,
    requiredEquipment: extracted.requiredEquipment || geminiResult?.required_equipment || null,
    requiredSpeciality: extracted.requiredSpeciality || geminiResult?.required_speciality || null,
  };
  const effectiveInsurer = preferredInsurer || geminiResult?.preferred_insurer || undefined;

  const matches = rankHospitals(hospitals, {
    latitude,
    longitude,
    radiusKm,
    requiredBedType: mergedReqs.requiredBedType,
    requiredSpeciality: mergedReqs.requiredSpeciality,
    requiredEquipment: mergedReqs.requiredEquipment,
    preferredInsurer: effectiveInsurer,
  }).slice(0, 5);

  let reply;
  let mode = "rules";
  if (geminiResult?.reply) {
    mode = "gemini";
    const parts = [];
    if (mergedReqs.isEmergency && !geminiResult.reply.includes("108")) {
      parts.push(copy.emergencyBanner);
    }
    parts.push(geminiResult.reply.trim());
    parts.push(copy.disclaimer);
    reply = parts.join("\n\n");
  } else {
    const lines = [];
    if (mergedReqs.isEmergency) {
      lines.push(copy.emergencyBanner);
    }
    if (matches.length > 0) {
      const top = matches[0];
      const topSummary = `${top.hospital_name}${typeof top.distance_km === "number" ? ` (${top.distance_km} km)` : ""}${top.match_reasons?.length ? ` — ${top.match_reasons.slice(0, 3).join(", ")}` : ""}`;
      lines.push(`${copy.foundPrefix(matches.length)}\nTop match: ${topSummary}`);
    } else {
      lines.push(copy.noHospitals);
    }
    lines.push(copy.disclaimer);
    reply = lines.join("\n\n");
  }

  return {
    mode,
    language: lang,
    is_emergency: mergedReqs.isEmergency,
    extracted_requirements: mergedReqs,
    reply,
    hospitals: matches.map((h) => ({
      id: h.id,
      hospital_name: h.hospital_name,
      address: h.address,
      distance_km: h.distance_km,
      match_score: h.match_score,
      match_reasons: h.match_reasons,
      freshness: h.freshness,
      maps: h.maps,
      emergency_contact: h.emergency_contact,
    })),
  };
}
