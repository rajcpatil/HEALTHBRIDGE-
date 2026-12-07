import { supabaseAdmin, supabasePublic } from "../config/supabase.js";
import { isSupabaseConfigured } from "../config/env.js";
import { runBachaoAssistant } from "../services/bachao.service.js";
import { ok } from "../utils/response.js";

export async function chatWithBachao(req, res) {
  let hospitals = [];

  if (isSupabaseConfigured()) {
    const db = supabaseAdmin || supabasePublic;
    const { data } = await db
      .from("hospitals")
      .select(
        `
        *,
        bed_availability (*),
        equipment_availability (*),
        doctors (*),
        hospital_insurance (
          acceptance_status,
          insurance_providers (provider_name)
        )
      `,
      )
      .eq("verification_status", "verified");
    hospitals = data || [];
  }

  const result = await runBachaoAssistant({
    message: req.body.message,
    language: req.body.language,
    latitude: req.body.latitude,
    longitude: req.body.longitude,
    radiusKm: req.body.radius,
    preferredInsurer: req.body.preferred_insurer,
    hospitals,
  });

  return ok(res, result);
}
