-- Run in Supabase SQL Editor.
-- CMS-created forms and their submissions.

CREATE TABLE IF NOT EXISTS custom_forms (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  description text DEFAULT '',
  confirmation_message text DEFAULT '',
  status text NOT NULL DEFAULT 'draft',
  fields jsonb NOT NULL DEFAULT '[]',
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS custom_form_submissions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  form_id uuid NOT NULL REFERENCES custom_forms(id) ON DELETE CASCADE,
  form_slug text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}',
  created_at timestamp with time zone DEFAULT now()
);

-- Appearance options, set per form in the CMS.
ALTER TABLE custom_forms ADD COLUMN IF NOT EXISTS dark_mode boolean NOT NULL DEFAULT false;
ALTER TABLE custom_forms ADD COLUMN IF NOT EXISTS invert_partner_logo boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS custom_forms_status_idx
  ON custom_forms (status, created_at DESC);
CREATE INDEX IF NOT EXISTS custom_form_submissions_form_idx
  ON custom_form_submissions (form_id, created_at DESC);

ALTER TABLE custom_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_form_submissions ENABLE ROW LEVEL SECURITY;

-- Migrate the original BeauArt seed from a display-style slug to a URL slug.
UPDATE custom_forms
SET slug = 'pov-elevate-beauart',
    updated_at = now()
WHERE slug = 'POV Elevate × BeauArt'
  AND NOT EXISTS (
    SELECT 1 FROM custom_forms WHERE slug = 'pov-elevate-beauart'
  );

-- Seed the existing BeauArt form so its current route keeps working.
INSERT INTO custom_forms (
  slug,
  title,
  description,
  confirmation_message,
  status,
  fields
) VALUES (
  'pov-elevate-beauart',
  'POV Elevate × BeauArt',
  'Registration Form',
  'Thank you for registering for POV Elevate × BeauArt. We look forward to welcoming you for three days of art, design and new perspectives.',
  'published',
  '[
    {"id":"fullName","label":"Full Name","type":"text","required":true,"options":[]},
    {"id":"email","label":"Email Address","type":"email","required":true,"options":[]},
    {"id":"contactNumber","label":"Contact Number","type":"tel","required":true,"options":[]},
    {"id":"companyStudioName","label":"Company / Studio Name","type":"text","required":false,"options":[]},
    {"id":"profileType","label":"You are a","type":"radio","required":true,"options":["Architect","Interior Designer","Artist","Homeowner","Design Enthusiast","Other"]},
    {"id":"preferredDate","label":"Preferred Date of Visit","type":"radio","required":true,"options":["8th January 2027","9th January 2027","10th January 2027"]}
  ]'
) ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  confirmation_message = EXCLUDED.confirmation_message,
  status = EXCLUDED.status,
  fields = EXCLUDED.fields,
  updated_at = now();
