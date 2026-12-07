import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  full_name: z.string().min(2).max(120),
  phone_number: z.string().min(7).max(20).optional(),
  role: z
    .enum(["Patient", "Hospital Administrator", "Hospital Staff", "Platform Administrator"])
    .default("Patient"),
  preferred_language: z.enum(["en", "hi", "mr"]).default("en"),
  hospital_id: z.string().uuid().optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const nearbyHospitalsQuerySchema = z.object({
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  radius: z.coerce.number().min(1).max(200).default(25),
  required_bed_type: z.enum(["General", "ICU", "Emergency"]).optional(),
  required_speciality: z.string().min(1).max(80).optional(),
  required_equipment: z.string().min(1).max(80).optional(),
  preferred_insurer: z.string().min(1).max(80).optional(),
});

export const bedUpdateSchema = z
  .object({
    general_total: z.number().int().min(0).optional(),
    general_available: z.number().int().min(0).optional(),
    icu_total: z.number().int().min(0).optional(),
    icu_available: z.number().int().min(0).optional(),
    emergency_total: z.number().int().min(0).optional(),
    emergency_available: z.number().int().min(0).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "Provide at least one bed field." });

export const equipmentUpdateSchema = z
  .object({
    ventilator_total: z.number().int().min(0).optional(),
    ventilator_available: z.number().int().min(0).optional(),
    oxygen_unit_total: z.number().int().min(0).optional(),
    oxygen_unit_available: z.number().int().min(0).optional(),
    dialysis_total: z.number().int().min(0).optional(),
    dialysis_available: z.number().int().min(0).optional(),
    operation_theatre_total: z.number().int().min(0).optional(),
    operation_theatre_available: z.number().int().min(0).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "Provide at least one equipment field." });

export const createDoctorSchema = z.object({
  hospital_id: z.string().uuid(),
  doctor_name: z.string().min(2).max(120),
  speciality: z.string().min(2).max(80),
  availability_status: z.enum(["on_duty", "in_surgery", "on_call", "off_duty"]).default("on_duty"),
  duty_start: z.string().min(4).max(8),
  duty_end: z.string().min(4).max(8),
  contact_information: z.string().max(120).optional(),
});

export const updateDoctorSchema = createDoctorSchema.partial().omit({ hospital_id: true });

export const ambulanceUpdateSchema = z.object({
  availability_status: z.enum(["available", "dispatched", "maintenance", "offline"]).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  estimated_response_time: z.number().int().min(0).max(240).nullable().optional(),
});

export const emergencyRequestSchema = z.object({
  required_speciality: z.string().max(80).optional(),
  required_bed_type: z.enum(["General", "ICU", "Emergency"]).optional(),
  required_equipment: z.string().max(80).optional(),
  patient_location: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    address: z.string().max(250).optional(),
  }),
  selected_hospital_id: z.string().uuid().optional(),
});

export const bachaoChatSchema = z.object({
  message: z.string().min(1).max(1000),
  language: z.enum(["en", "hi", "mr"]).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  radius: z.number().min(1).max(200).default(25),
  preferred_insurer: z.string().max(80).optional(),
});

export const verifyHospitalSchema = z.object({
  verification_status: z.enum(["pending", "verified", "rejected", "suspended"]),
});
