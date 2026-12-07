/**
 * Future-ready modular integration layer for:
 * - Ayushman Bharat Digital Mission (ABDM) / ABHA workflows
 * - eHospital / NIC
 * - Authorized Hospital Management Information Systems (HMIS)
 *
 * IMPORTANT: No live external HMIS/ABDM connection is active until authorized
 * hospital-side credentials and sandbox/production certificates are configured.
 */

export function getIntegrationStatus() {
  return {
    abdm: {
      configured: false,
      note: "Requires authorized ABDM sandbox/production client credentials and HIP/HIU registration.",
    },
    ehospital_nic: {
      configured: false,
      note: "Requires authorized NIC eHospital hospital-side API access.",
    },
    hmis_webhook: {
      configured: false,
      note: "Ready for authorized hospital HMIS push updates via signed webhook.",
    },
  };
}

export async function syncFromHospitalHmis() {
  throw new Error(
    "External HMIS integration is not connected. Authorized hospital API credentials are required.",
  );
}
