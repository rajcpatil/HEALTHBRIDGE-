-- HealthBridge PostgreSQL Schema (Supabase)
-- Run in Supabase SQL Editor or via `supabase db push`

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- A. hospitals
CREATE TABLE IF NOT EXISTS public.hospitals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_name TEXT NOT NULL,
  hospital_registration_number TEXT NOT NULL UNIQUE,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  contact_number TEXT NOT NULL,
  email TEXT NOT NULL,
  emergency_contact TEXT NOT NULL,
  hospital_type TEXT NOT NULL CHECK (hospital_type IN ('Government', 'Private', 'Trust', 'Charitable')),
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hospitals_city ON public.hospitals (city);
CREATE INDEX IF NOT EXISTS idx_hospitals_verification ON public.hospitals (verification_status);
CREATE INDEX IF NOT EXISTS idx_hospitals_coords ON public.hospitals (latitude, longitude);

-- H. users (linked to Supabase Auth auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone_number TEXT,
  role TEXT NOT NULL DEFAULT 'Patient' CHECK (role IN ('Patient', 'Hospital Administrator', 'Hospital Staff', 'Platform Administrator')),
  preferred_language TEXT NOT NULL DEFAULT 'en',
  hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL,
  staff_permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON public.users (role);
CREATE INDEX IF NOT EXISTS idx_users_hospital ON public.users (hospital_id);

-- B. bed_availability
CREATE TABLE IF NOT EXISTS public.bed_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id UUID NOT NULL UNIQUE REFERENCES public.hospitals(id) ON DELETE CASCADE,
  general_total INTEGER NOT NULL DEFAULT 0 CHECK (general_total >= 0),
  general_available INTEGER NOT NULL DEFAULT 0 CHECK (general_available >= 0 AND general_available <= general_total),
  icu_total INTEGER NOT NULL DEFAULT 0 CHECK (icu_total >= 0),
  icu_available INTEGER NOT NULL DEFAULT 0 CHECK (icu_available >= 0 AND icu_available <= icu_total),
  emergency_total INTEGER NOT NULL DEFAULT 0 CHECK (emergency_total >= 0),
  emergency_available INTEGER NOT NULL DEFAULT 0 CHECK (emergency_available >= 0 AND emergency_available <= emergency_total),
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES public.users(id) ON DELETE SET NULL
);

-- C. equipment_availability
CREATE TABLE IF NOT EXISTS public.equipment_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id UUID NOT NULL UNIQUE REFERENCES public.hospitals(id) ON DELETE CASCADE,
  ventilator_total INTEGER NOT NULL DEFAULT 0 CHECK (ventilator_total >= 0),
  ventilator_available INTEGER NOT NULL DEFAULT 0 CHECK (ventilator_available >= 0 AND ventilator_available <= ventilator_total),
  oxygen_unit_total INTEGER NOT NULL DEFAULT 0 CHECK (oxygen_unit_total >= 0),
  oxygen_unit_available INTEGER NOT NULL DEFAULT 0 CHECK (oxygen_unit_available >= 0 AND oxygen_unit_available <= oxygen_unit_total),
  dialysis_total INTEGER NOT NULL DEFAULT 0 CHECK (dialysis_total >= 0),
  dialysis_available INTEGER NOT NULL DEFAULT 0 CHECK (dialysis_available >= 0 AND dialysis_available <= dialysis_total),
  operation_theatre_total INTEGER NOT NULL DEFAULT 0 CHECK (operation_theatre_total >= 0),
  operation_theatre_available INTEGER NOT NULL DEFAULT 0 CHECK (operation_theatre_available >= 0 AND operation_theatre_available <= operation_theatre_total),
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES public.users(id) ON DELETE SET NULL
);

-- D. doctors
CREATE TABLE IF NOT EXISTS public.doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  doctor_name TEXT NOT NULL,
  speciality TEXT NOT NULL,
  availability_status TEXT NOT NULL DEFAULT 'on_duty' CHECK (availability_status IN ('on_duty', 'in_surgery', 'on_call', 'off_duty')),
  duty_start TIME NOT NULL,
  duty_end TIME NOT NULL,
  contact_information TEXT,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_doctors_hospital ON public.doctors (hospital_id);
CREATE INDEX IF NOT EXISTS idx_doctors_speciality ON public.doctors (speciality);

-- E. insurance_providers
CREATE TABLE IF NOT EXISTS public.insurance_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_name TEXT NOT NULL UNIQUE,
  provider_logo TEXT,
  contact_information TEXT
);

-- F. hospital_insurance
CREATE TABLE IF NOT EXISTS public.hospital_insurance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  insurance_provider_id UUID NOT NULL REFERENCES public.insurance_providers(id) ON DELETE CASCADE,
  acceptance_status TEXT NOT NULL DEFAULT 'cashless' CHECK (acceptance_status IN ('cashless', 'reimbursement', 'not_accepted')),
  covered_services JSONB NOT NULL DEFAULT '[]'::jsonb,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'expired')),
  verified_at TIMESTAMPTZ,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (hospital_id, insurance_provider_id)
);

CREATE INDEX IF NOT EXISTS idx_hospital_insurance_hosp ON public.hospital_insurance (hospital_id);
CREATE INDEX IF NOT EXISTS idx_hospital_insurance_prov ON public.hospital_insurance (insurance_provider_id);

-- G. ambulance_availability
CREATE TABLE IF NOT EXISTS public.ambulance_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  ambulance_identifier TEXT NOT NULL UNIQUE,
  ambulance_type TEXT NOT NULL DEFAULT 'BLS' CHECK (ambulance_type IN ('BLS', 'ALS', 'Cardiac')),
  availability_status TEXT NOT NULL DEFAULT 'available' CHECK (availability_status IN ('available', 'dispatched', 'maintenance', 'offline')),
  latitude DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180),
  estimated_response_time INTEGER CHECK (estimated_response_time IS NULL OR estimated_response_time >= 0),
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ambulance_hospital ON public.ambulance_availability (hospital_id);
CREATE INDEX IF NOT EXISTS idx_ambulance_status ON public.ambulance_availability (availability_status);

-- I. hospital_update_logs
CREATE TABLE IF NOT EXISTS public.hospital_update_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  updated_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  update_type TEXT NOT NULL,
  previous_value JSONB,
  new_value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_logs_hospital_time ON public.hospital_update_logs (hospital_id, updated_at DESC);

-- J. emergency_requests
CREATE TABLE IF NOT EXISTS public.emergency_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  required_speciality TEXT,
  required_bed_type TEXT CHECK (required_bed_type IS NULL OR required_bed_type IN ('General', 'ICU', 'Emergency')),
  required_equipment TEXT,
  patient_location JSONB NOT NULL,
  selected_hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL,
  request_status TEXT NOT NULL DEFAULT 'pending' CHECK (request_status IN ('pending', 'acknowledged', 'ambulance_dispatched', 'admitted', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_emergency_patient ON public.emergency_requests (patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_emergency_hospital ON public.emergency_requests (selected_hospital_id, created_at DESC);
