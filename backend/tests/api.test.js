import test from "node:test";
import assert from "node:assert/strict";
import { haversineKm, buildGoogleMapsLinks } from "../src/utils/geo.js";
import { evaluateStaleness } from "../src/utils/stale.js";
import { rankHospitals } from "../src/services/matching.service.js";
import { runBachaoAssistant, extractRequirements } from "../src/services/bachao.service.js";
import app from "../src/app.js";

const demoHospitals = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    hospital_name: "City General Hospital (Demo)",
    address: "142 MG Road, Shivaji Nagar, Pune",
    latitude: 18.5308,
    longitude: 73.8475,
    emergency_contact: "+91 20 4000 1108",
    verification_status: "verified",
    updated_at: new Date().toISOString(),
    bed_availability: [
      {
        general_total: 40,
        general_available: 18,
        icu_total: 12,
        icu_available: 2,
        emergency_total: 10,
        emergency_available: 5,
        last_updated: new Date().toISOString(),
      },
    ],
    equipment_availability: [
      {
        ventilator_total: 10,
        ventilator_available: 6,
        oxygen_unit_total: 30,
        oxygen_unit_available: 22,
        dialysis_total: 4,
        dialysis_available: 1,
        operation_theatre_total: 4,
        operation_theatre_available: 0,
        last_updated: new Date().toISOString(),
      },
    ],
    doctors: [
      { doctor_name: "Dr. A. Rao", speciality: "Cardiology", availability_status: "on_duty" },
    ],
    hospital_insurance: [
      {
        acceptance_status: "cashless",
        insurance_providers: { provider_name: "Star Health" },
      },
    ],
  },
  {
    id: "11111111-1111-4111-8111-111111111199",
    hospital_name: "Unverified Clinic (Demo)",
    address: "Test Road",
    latitude: 18.531,
    longitude: 73.848,
    verification_status: "pending",
    updated_at: new Date().toISOString(),
    bed_availability: [{ icu_available: 10 }],
    equipment_availability: [],
    doctors: [],
    hospital_insurance: [],
  },
];

test("haversineKm computes distance accurately and buildGoogleMapsLinks uses free URLs", () => {
  const dist = haversineKm(18.5308, 73.8475, 18.559, 73.7868);
  assert.ok(dist > 6 && dist < 8, `Expected ~7.1km, got ${dist}`);
  const links = buildGoogleMapsLinks(18.5308, 73.8475, 18.52, 73.85);
  assert.ok(links.directionsUrl.startsWith("https://www.google.com/maps/dir/?api=1"));
  assert.ok(links.embedUrl.includes("output=embed"));
});

test("evaluateStaleness flags old updates and missing timestamps", () => {
  const fresh = evaluateStaleness(new Date().toISOString());
  assert.equal(fresh.isStale, false);
  const old = evaluateStaleness(new Date(Date.now() - 90 * 60000).toISOString());
  assert.equal(old.isStale, true);
  assert.match(old.indicator, /Stale data/);
});

test("rankHospitals excludes unverified hospitals and ranks by suitability", () => {
  const ranked = rankHospitals(demoHospitals, {
    latitude: 18.53,
    longitude: 73.847,
    radiusKm: 25,
    requiredBedType: "ICU",
    requiredSpeciality: "Cardiology",
    requiredEquipment: "ventilator",
    preferredInsurer: "Star Health",
  });
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].id, demoHospitals[0].id);
  assert.ok(ranked[0].match_reasons.some((r) => r.includes("ICU")));
  assert.match(ranked[0].disclaimer, /does not guarantee admission/);
});

test("Bachao Bot detects emergencies, extracts requirements, and responds in Hindi/English", async () => {
  const reqs = extractRequirements("65 year old with chest pain needs ICU and ventilator");
  assert.equal(reqs.isEmergency, true);
  assert.equal(reqs.requiredBedType, "ICU");
  assert.equal(reqs.requiredEquipment, "ventilator");
  assert.equal(reqs.requiredSpeciality, "Cardiology");

  const hiRes = await runBachaoAssistant({
    message: "सीने में दर्द है, ICU बेड चाहिए",
    language: "hi",
    hospitals: demoHospitals,
  });
  assert.equal(hiRes.language, "hi");
  assert.equal(hiRes.is_emergency, true);
  assert.match(hiRes.reply, /108/);
  assert.ok(["rules", "gemini"].includes(hiRes.mode));

  const hinglish = extractRequirements("dada ko saans lene me dikkat ho rahi hai");
  assert.equal(hinglish.isEmergency, true);
  assert.equal(hinglish.requiredBedType, "ICU");
});

test("Express API /api/health, /api/bachao/chat, and protected route auth guard work", async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${base}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.data.service, "healthbridge-backend");

    const chatRes = await fetch(`${base}/api/bachao/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Need ICU bed for chest pain", language: "en" }),
    });
    assert.equal(chatRes.status, 200);
    const chatJson = await chatRes.json();
    assert.equal(chatJson.ok, true);
    assert.equal(chatJson.data.is_emergency, true);

    // Unauthorized access to protected endpoint must be rejected (401 or 503 when Supabase unconfigured)
    const unauthRes = await fetch(`${base}/api/beds/11111111-1111-4111-8111-111111111101`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ icu_available: 3 }),
    });
    assert.ok([401, 503].includes(unauthRes.status));
  } finally {
    server.close();
  }
});
