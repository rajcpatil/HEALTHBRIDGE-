import { buildGoogleMapsLinks, haversineKm } from "../utils/geo.js";
import { evaluateStaleness } from "../utils/stale.js";

const BED_FIELD_MAP = {
  general: "general_available",
  icu: "icu_available",
  emergency: "emergency_available",
};

const EQUIPMENT_FIELD_MAP = {
  ventilator: "ventilator_available",
  ventilators: "ventilator_available",
  oxygen: "oxygen_unit_available",
  "oxygen unit": "oxygen_unit_available",
  dialysis: "dialysis_available",
  "operation theatre": "operation_theatre_available",
  theatre: "operation_theatre_available",
  ot: "operation_theatre_available",
};

/**
 * Multi-factor hospital matching & ranking algorithm.
 * Never ranks by distance alone and never guarantees admission.
 */
export function rankHospitals(hospitals, criteria = {}) {
  const {
    latitude,
    longitude,
    radiusKm = 25,
    requiredBedType,
    requiredSpeciality,
    requiredEquipment,
    preferredInsurer,
  } = criteria;

  const hasCoords =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    !Number.isNaN(latitude) &&
    !Number.isNaN(longitude);

  const scored = hospitals
    .filter((h) => h.verification_status === "verified")
    .map((h) => {
      const reasons = [];
      let score = 0;

      const distanceKm = hasCoords
        ? haversineKm(latitude, longitude, h.latitude, h.longitude)
        : null;

      if (distanceKm !== null && distanceKm > radiusKm) {
        return null;
      }

      // 1. Verification bonus
      score += 20;
      reasons.push("Verified hospital");

      // 2. Bed availability
      const beds = h.bed_availability?.[0] || h.bed_availability || null;
      if (beds) {
        const bedKey = requiredBedType
          ? BED_FIELD_MAP[requiredBedType.toLowerCase()]
          : null;
        if (bedKey) {
          const count = beds[bedKey] ?? 0;
          if (count > 0) {
            score += Math.min(30, 15 + count * 2);
            reasons.push(`${count} ${requiredBedType} bed(s) reported available`);
          } else {
            score -= 25;
            reasons.push(`0 ${requiredBedType} beds currently reported`);
          }
        } else {
          const totalFree =
            (beds.general_available || 0) +
            (beds.icu_available || 0) +
            (beds.emergency_available || 0);
          if (totalFree > 0) {
            score += Math.min(20, totalFree);
            reasons.push(`${totalFree} total bed(s) reported available`);
          }
        }
      }

      // 3. Equipment availability
      const equip = h.equipment_availability?.[0] || h.equipment_availability || null;
      if (requiredEquipment && equip) {
        const eqKey = EQUIPMENT_FIELD_MAP[requiredEquipment.toLowerCase()];
        if (eqKey) {
          const eqCount = equip[eqKey] ?? 0;
          if (eqCount > 0) {
            score += 20;
            reasons.push(`${requiredEquipment} available (${eqCount})`);
          } else {
            score -= 20;
            reasons.push(`${requiredEquipment} currently unavailable`);
          }
        }
      }

      // 4. Doctor speciality on duty
      const doctors = h.doctors || [];
      if (requiredSpeciality) {
        const specLower = requiredSpeciality.toLowerCase();
        const matchingDocs = doctors.filter(
          (d) =>
            d.speciality.toLowerCase().includes(specLower) &&
            ["on_duty", "on_call"].includes(d.availability_status),
        );
        if (matchingDocs.length > 0) {
          score += 20;
          reasons.push(`${matchingDocs.length} ${requiredSpeciality} specialist(s) on duty/on-call`);
        } else {
          score -= 10;
          reasons.push(`No ${requiredSpeciality} specialist currently listed on duty`);
        }
      }

      // 5. Insurance acceptance
      const insList = h.hospital_insurance || [];
      if (preferredInsurer) {
        const insLower = preferredInsurer.toLowerCase();
        const insMatch = insList.find((hi) =>
          hi.insurance_providers?.provider_name?.toLowerCase().includes(insLower),
        );
        if (insMatch && insMatch.acceptance_status !== "not_accepted") {
          score += insMatch.acceptance_status === "cashless" ? 15 : 8;
          reasons.push(
            `Accepts ${insMatch.insurance_providers.provider_name} (${insMatch.acceptance_status}, policy confirmation still required)`,
          );
        }
      }

      // 6. Distance penalty (closer is better, but never sole factor)
      if (distanceKm !== null) {
        score -= Math.min(25, distanceKm * 1.5);
        reasons.push(`${distanceKm} km away`);
      }

      // 7. Staleness check
      const lastUpdated = beds?.last_updated || equip?.last_updated || h.updated_at;
      const freshness = evaluateStaleness(lastUpdated);
      if (freshness.isStale) {
        score -= 10;
      }

      return {
        ...h,
        distance_km: distanceKm,
        match_score: Math.round(score * 10) / 10,
        match_reasons: reasons,
        freshness,
        maps: buildGoogleMapsLinks(h.latitude, h.longitude, latitude, longitude),
        disclaimer:
          "Availability is based on the latest hospital-submitted update and does not guarantee admission. Please call the hospital to reconfirm critical beds/equipment before travelling.",
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.match_score - a.match_score);

  return scored;
}
