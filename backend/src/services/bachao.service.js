import { rankHospitals } from "./matching.service.js";

const EMERGENCY_KEYWORDS = [
  "chest pain",
  "heart attack",
  "unconscious",
  "not breathing",
  "stroke",
  "severe bleeding",
  "accident",
  "seizure",
  "choking",
  "emergency",
  "108",
  "सीने में दर्द",
  "बेहोश",
  "हार्ट अटैक",
  "छातीत दुखणे",
];

const LANG_MESSAGES = {
  en: {
    emergencyBanner:
      "POTENTIAL EMERGENCY: Call emergency helpline 108 (or local emergency services) immediately. Do not delay care to continue chatting.",
    disclaimer:
      "Note: Bachao Bot is a navigation assistant, not a doctor. It does not diagnose or prescribe. Reconfirm bed availability by calling the hospital before travelling.",
    noHospitals: "No verified hospitals matched your filters in the database right now.",
    foundPrefix: (n) => `Found ${n} verified hospital(s) ranked by suitability and distance:`,
  },
  hi: {
    emergencyBanner:
      "संभावित आपात स्थिति: तुरंत 108 आपातकालीन हेल्पलाइन पर कॉल करें। चैट जारी रखने के लिए इलाज में देरी न करें।",
    disclaimer:
      "नोट: बचाओ बॉट एक सहायता प्रणाली है, डॉक्टर नहीं। यह निदान या दवा नहीं बताता। जाने से पहले अस्पताल को कॉल करके बेड की पुष्टि करें।",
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
    return text.includes("आहे") || text.includes("कृपया") ? "mr" : "hi";
  }
  return "en";
}

export function extractRequirements(message) {
  const q = message.toLowerCase();
  const isEmergency = EMERGENCY_KEYWORDS.some((kw) => q.includes(kw));

  let requiredBedType = null;
  if (q.includes("icu") || q.includes("critical") || q.includes("heart") || q.includes("stroke")) {
    requiredBedType = "ICU";
  } else if (q.includes("emergency") || q.includes("accident") || q.includes("trauma")) {
    requiredBedType = "Emergency";
  } else if (q.includes("general") || q.includes("ward")) {
    requiredBedType = "General";
  }

  let requiredEquipment = null;
  if (q.includes("ventilator")) requiredEquipment = "ventilator";
  else if (q.includes("oxygen")) requiredEquipment = "oxygen";
  else if (q.includes("dialysis")) requiredEquipment = "dialysis";
  else if (q.includes("theatre") || q.includes("surgery") || q.includes("ot")) {
    requiredEquipment = "operation theatre";
  }

  let requiredSpeciality = null;
  if (q.includes("cardio") || q.includes("heart") || q.includes("chest")) {
    requiredSpeciality = "Cardiology";
  } else if (q.includes("neuro") || q.includes("stroke") || q.includes("head")) {
    requiredSpeciality = "Neurology";
  } else if (q.includes("ortho") || q.includes("fracture")) {
    requiredSpeciality = "Orthopedics";
  } else if (q.includes("pediatric") || q.includes("child")) {
    requiredSpeciality = "Pediatrics";
  }

  return { isEmergency, requiredBedType, requiredEquipment, requiredSpeciality };
}

/**
 * Modular Bachao Bot handler.
 * An external LLM adapter can be plugged in later without changing route contracts.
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
  const lang = detectLanguage(message, language);
  const copy = LANG_MESSAGES[lang] || LANG_MESSAGES.en;
  const extracted = extractRequirements(message);

  const matches = rankHospitals(hospitals, {
    latitude,
    longitude,
    radiusKm,
    requiredBedType: extracted.requiredBedType,
    requiredSpeciality: extracted.requiredSpeciality,
    requiredEquipment: extracted.requiredEquipment,
    preferredInsurer,
  }).slice(0, 5);

  const lines = [];
  if (extracted.isEmergency) {
    lines.push(copy.emergencyBanner);
  }
  lines.push(matches.length > 0 ? copy.foundPrefix(matches.length) : copy.noHospitals);
  lines.push(copy.disclaimer);

  return {
    language: lang,
    is_emergency: extracted.isEmergency,
    extracted_requirements: extracted,
    reply: lines.join("\n\n"),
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
