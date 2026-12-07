-- Clearly labelled DEMO DATA for HealthBridge development & testing.
-- Do NOT present this seed data as live production hospital availability.

INSERT INTO public.hospitals (
  id, hospital_name, hospital_registration_number, address, city, state, pincode,
  latitude, longitude, contact_number, email, emergency_contact, hospital_type, verification_status
) VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'City General Hospital (Demo)',
    'MH-REG-2019-48210',
    '142 MG Road, Shivaji Nagar',
    'Pune',
    'Maharashtra',
    '411005',
    18.5308,
    73.8475,
    '+91 20 4000 1100',
    'contact@citygeneralpune.org',
    '+91 20 4000 1108',
    'Private',
    'verified'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'St. Jude Medical Centre (Demo)',
    'MH-REG-2017-31904',
    '88 Kalyani Nagar Main Road',
    'Pune',
    'Maharashtra',
    '411006',
    18.5463,
    73.9033,
    '+91 20 4000 2200',
    'desk@stjudepune.org',
    '+91 20 4000 2242',
    'Trust',
    'verified'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Lakeview Community Hospital (Demo)',
    'MH-REG-2021-55109',
    '19 Baner Link Road',
    'Pune',
    'Maharashtra',
    '411045',
    18.5590,
    73.7868,
    '+91 20 4000 3300',
    'care@lakeviewbaner.org',
    '+91 20 4000 3390',
    'Government',
    'verified'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.bed_availability (
  hospital_id, general_total, general_available, icu_total, icu_available, emergency_total, emergency_available, last_updated
) VALUES
  ('11111111-1111-4111-8111-111111111101', 40, 18, 12, 2, 10, 5, NOW()),
  ('11111111-1111-4111-8111-111111111102', 35, 6, 10, 0, 8, 2, NOW() - INTERVAL '45 minutes'),
  ('11111111-1111-4111-8111-111111111103', 50, 29, 14, 6, 10, 7, NOW())
ON CONFLICT (hospital_id) DO NOTHING;

INSERT INTO public.equipment_availability (
  hospital_id, ventilator_total, ventilator_available, oxygen_unit_total, oxygen_unit_available,
  dialysis_total, dialysis_available, operation_theatre_total, operation_theatre_available, last_updated
) VALUES
  ('11111111-1111-4111-8111-111111111101', 10, 6, 30, 22, 4, 1, 4, 0, NOW()),
  ('11111111-1111-4111-8111-111111111102', 8, 0, 20, 4, 5, 3, 3, 1, NOW() - INTERVAL '45 minutes'),
  ('11111111-1111-4111-8111-111111111103', 12, 9, 40, 32, 6, 4, 5, 3, NOW())
ON CONFLICT (hospital_id) DO NOTHING;

INSERT INTO public.doctors (hospital_id, doctor_name, speciality, availability_status, duty_start, duty_end, contact_information) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Dr. A. Rao', 'Cardiology', 'on_duty', '08:00', '20:00', 'Ext 101'),
  ('11111111-1111-4111-8111-111111111101', 'Dr. S. Iyer', 'Orthopedics', 'on_duty', '09:00', '21:00', 'Ext 104'),
  ('11111111-1111-4111-8111-111111111101', 'Dr. M. Khan', 'Neurology', 'in_surgery', '08:00', '18:00', 'Ext 109'),
  ('11111111-1111-4111-8111-111111111102', 'Dr. R. Bose', 'Cardiology', 'on_call', '10:00', '22:00', 'Ext 201'),
  ('11111111-1111-4111-8111-111111111102', 'Dr. L. Fernandes', 'Pediatrics', 'on_duty', '08:00', '20:00', 'Ext 203'),
  ('11111111-1111-4111-8111-111111111103', 'Dr. K. Das', 'Cardiology', 'on_duty', '08:00', '20:00', 'Ext 301'),
  ('11111111-1111-4111-8111-111111111103', 'Dr. J. Pillai', 'Neurology', 'on_duty', '08:00', '20:00', 'Ext 305')
ON CONFLICT DO NOTHING;

INSERT INTO public.insurance_providers (id, provider_name, provider_logo, contact_information) VALUES
  ('22222222-2222-4222-8222-222222222201', 'Star Health', NULL, '1800-425-2255'),
  ('22222222-2222-4222-8222-222222222202', 'HDFC Ergo', NULL, '1800-266-0700'),
  ('22222222-2222-4222-8222-222222222203', 'ICICI Lombard', NULL, '1800-266-6000'),
  ('22222222-2222-4222-8222-222222222204', 'CGHS', NULL, '1800-114-416')
ON CONFLICT (provider_name) DO NOTHING;

INSERT INTO public.hospital_insurance (hospital_id, insurance_provider_id, acceptance_status, covered_services, verification_status, verified_at) VALUES
  ('11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'cashless', '["ICU", "Emergency", "Surgery"]'::jsonb, 'verified', NOW()),
  ('11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', 'cashless', '["ICU", "General Ward"]'::jsonb, 'verified', NOW()),
  ('11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222201', 'cashless', '["Emergency", "Dialysis"]'::jsonb, 'verified', NOW()),
  ('11111111-1111-4111-8111-111111111103', '22222222-2222-4222-8222-222222222202', 'cashless', '["ICU", "Emergency", "Cardiac"]'::jsonb, 'verified', NOW()),
  ('11111111-1111-4111-8111-111111111103', '22222222-2222-4222-8222-222222222204', 'cashless', '["General Ward", "ICU"]'::jsonb, 'verified', NOW())
ON CONFLICT (hospital_id, insurance_provider_id) DO NOTHING;

INSERT INTO public.ambulance_availability (hospital_id, ambulance_identifier, ambulance_type, availability_status, latitude, longitude, estimated_response_time) VALUES
  ('11111111-1111-4111-8111-111111111101', 'MH-12-AMB-101', 'ALS', 'available', 18.5312, 73.8480, 6),
  ('11111111-1111-4111-8111-111111111101', 'MH-12-AMB-102', 'Cardiac', 'available', 18.5295, 73.8460, 7),
  ('11111111-1111-4111-8111-111111111102', 'MH-12-AMB-201', 'BLS', 'available', 18.5450, 73.9010, 9),
  ('11111111-1111-4111-8111-111111111103', 'MH-12-AMB-301', 'ALS', 'available', 18.5585, 73.7880, 12)
ON CONFLICT (ambulance_identifier) DO NOTHING;
