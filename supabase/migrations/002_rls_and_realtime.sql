-- HealthBridge Row Level Security (RLS) & Realtime Publication

-- Helper functions for RLS
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_hospital_id()
RETURNS UUID
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT hospital_id FROM public.users WHERE id = auth.uid();
$$;

-- Enable RLS on all tables
ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bed_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.insurance_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospital_insurance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ambulance_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospital_update_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_requests ENABLE ROW LEVEL SECURITY;

-- HOSPITALS: Verified hospitals readable by anyone; unverified readable by Platform Admin or own Hospital Admin
DROP POLICY IF EXISTS "Public read verified hospitals" ON public.hospitals;
CREATE POLICY "Public read verified hospitals"
  ON public.hospitals FOR SELECT
  USING (
    verification_status = 'verified'
    OR public.current_user_role() = 'Platform Administrator'
    OR id = public.current_user_hospital_id()
  );

DROP POLICY IF EXISTS "Platform or Hospital Admin update hospitals" ON public.hospitals;
CREATE POLICY "Platform or Hospital Admin update hospitals"
  ON public.hospitals FOR UPDATE
  USING (
    public.current_user_role() = 'Platform Administrator'
    OR (public.current_user_role() = 'Hospital Administrator' AND id = public.current_user_hospital_id())
  );

DROP POLICY IF EXISTS "Platform Admin insert hospitals" ON public.hospitals;
CREATE POLICY "Platform Admin insert hospitals"
  ON public.hospitals FOR INSERT
  WITH CHECK (public.current_user_role() = 'Platform Administrator');

-- USERS: Users read/update own profile; Platform Admin reads all
DROP POLICY IF EXISTS "Users read own or Platform Admin reads all" ON public.users;
CREATE POLICY "Users read own or Platform Admin reads all"
  ON public.users FOR SELECT
  USING (id = auth.uid() OR public.current_user_role() = 'Platform Administrator');

DROP POLICY IF EXISTS "Users update own profile" ON public.users;
CREATE POLICY "Users update own profile"
  ON public.users FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "Users insert own profile" ON public.users;
CREATE POLICY "Users insert own profile"
  ON public.users FOR INSERT
  WITH CHECK (id = auth.uid());

-- BED AVAILABILITY: Public read for verified hospitals; Hospital Admin/Staff update own hospital only
DROP POLICY IF EXISTS "Public read bed availability" ON public.bed_availability;
CREATE POLICY "Public read bed availability"
  ON public.bed_availability FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.hospitals h
      WHERE h.id = hospital_id
        AND (h.verification_status = 'verified' OR h.id = public.current_user_hospital_id() OR public.current_user_role() = 'Platform Administrator')
    )
  );

DROP POLICY IF EXISTS "Hospital staff/admin update beds" ON public.bed_availability;
CREATE POLICY "Hospital staff/admin update beds"
  ON public.bed_availability FOR UPDATE
  USING (
    public.current_user_role() IN ('Hospital Administrator', 'Hospital Staff')
    AND hospital_id = public.current_user_hospital_id()
  );

-- EQUIPMENT AVAILABILITY
DROP POLICY IF EXISTS "Public read equipment availability" ON public.equipment_availability;
CREATE POLICY "Public read equipment availability"
  ON public.equipment_availability FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.hospitals h
      WHERE h.id = hospital_id
        AND (h.verification_status = 'verified' OR h.id = public.current_user_hospital_id() OR public.current_user_role() = 'Platform Administrator')
    )
  );

DROP POLICY IF EXISTS "Hospital staff/admin update equipment" ON public.equipment_availability;
CREATE POLICY "Hospital staff/admin update equipment"
  ON public.equipment_availability FOR UPDATE
  USING (
    public.current_user_role() IN ('Hospital Administrator', 'Hospital Staff')
    AND hospital_id = public.current_user_hospital_id()
  );

-- DOCTORS
DROP POLICY IF EXISTS "Public read doctors" ON public.doctors;
CREATE POLICY "Public read doctors"
  ON public.doctors FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.hospitals h
      WHERE h.id = hospital_id
        AND (h.verification_status = 'verified' OR h.id = public.current_user_hospital_id() OR public.current_user_role() = 'Platform Administrator')
    )
  );

DROP POLICY IF EXISTS "Hospital admin/staff manage doctors" ON public.doctors;
CREATE POLICY "Hospital admin/staff manage doctors"
  ON public.doctors FOR ALL
  USING (
    public.current_user_role() IN ('Hospital Administrator', 'Hospital Staff')
    AND hospital_id = public.current_user_hospital_id()
  );

-- INSURANCE PROVIDERS & HOSPITAL INSURANCE
DROP POLICY IF EXISTS "Public read insurance providers" ON public.insurance_providers;
CREATE POLICY "Public read insurance providers"
  ON public.insurance_providers FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Public read hospital insurance" ON public.hospital_insurance;
CREATE POLICY "Public read hospital insurance"
  ON public.hospital_insurance FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.hospitals h
      WHERE h.id = hospital_id
        AND (h.verification_status = 'verified' OR h.id = public.current_user_hospital_id() OR public.current_user_role() = 'Platform Administrator')
    )
  );

DROP POLICY IF EXISTS "Hospital admin manage hospital insurance" ON public.hospital_insurance;
CREATE POLICY "Hospital admin manage hospital insurance"
  ON public.hospital_insurance FOR ALL
  USING (
    public.current_user_role() = 'Hospital Administrator'
    AND hospital_id = public.current_user_hospital_id()
  );

-- AMBULANCE AVAILABILITY
DROP POLICY IF EXISTS "Public read ambulances" ON public.ambulance_availability;
CREATE POLICY "Public read ambulances"
  ON public.ambulance_availability FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.hospitals h
      WHERE h.id = hospital_id
        AND (h.verification_status = 'verified' OR h.id = public.current_user_hospital_id() OR public.current_user_role() = 'Platform Administrator')
    )
  );

DROP POLICY IF EXISTS "Hospital staff/admin update ambulances" ON public.ambulance_availability;
CREATE POLICY "Hospital staff/admin update ambulances"
  ON public.ambulance_availability FOR UPDATE
  USING (
    public.current_user_role() IN ('Hospital Administrator', 'Hospital Staff')
    AND hospital_id = public.current_user_hospital_id()
  );

-- HOSPITAL UPDATE LOGS
DROP POLICY IF EXISTS "Authorized staff/admin read logs" ON public.hospital_update_logs;
CREATE POLICY "Authorized staff/admin read logs"
  ON public.hospital_update_logs FOR SELECT
  USING (
    public.current_user_role() = 'Platform Administrator'
    OR (public.current_user_role() IN ('Hospital Administrator', 'Hospital Staff') AND hospital_id = public.current_user_hospital_id())
  );

DROP POLICY IF EXISTS "Authorized staff/admin insert logs" ON public.hospital_update_logs;
CREATE POLICY "Authorized staff/admin insert logs"
  ON public.hospital_update_logs FOR INSERT
  WITH CHECK (
    public.current_user_role() IN ('Hospital Administrator', 'Hospital Staff', 'Platform Administrator')
  );

-- EMERGENCY REQUESTS: Patients see/create only their own; Hospital Admin/Staff see requests for their hospital
DROP POLICY IF EXISTS "Patients read own emergency requests" ON public.emergency_requests;
CREATE POLICY "Patients read own emergency requests"
  ON public.emergency_requests FOR SELECT
  USING (
    patient_id = auth.uid()
    OR (public.current_user_role() IN ('Hospital Administrator', 'Hospital Staff') AND selected_hospital_id = public.current_user_hospital_id())
    OR public.current_user_role() = 'Platform Administrator'
  );

DROP POLICY IF EXISTS "Patients create own emergency requests" ON public.emergency_requests;
CREATE POLICY "Patients create own emergency requests"
  ON public.emergency_requests FOR INSERT
  WITH CHECK (patient_id = auth.uid());

-- Enable Supabase Realtime for live availability updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.bed_availability;
ALTER PUBLICATION supabase_realtime ADD TABLE public.equipment_availability;
ALTER PUBLICATION supabase_realtime ADD TABLE public.doctors;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ambulance_availability;
ALTER PUBLICATION supabase_realtime ADD TABLE public.emergency_requests;
