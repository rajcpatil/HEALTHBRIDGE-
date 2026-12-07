import { supabaseAdmin } from "../config/supabase.js";

export async function recordAuditLog({
  hospitalId,
  updatedBy,
  updateType,
  previousValue,
  newValue,
}) {
  if (!supabaseAdmin) return;
  const { error } = await supabaseAdmin.from("hospital_update_logs").insert({
    hospital_id: hospitalId,
    updated_by: updatedBy,
    update_type: updateType,
    previous_value: previousValue ?? null,
    new_value: newValue,
  });
  if (error) {
    console.error("[AuditLog] Failed to write log:", error.message);
  }
}
