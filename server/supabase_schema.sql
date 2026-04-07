-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)

-- Enable pgcrypto for UUIDs/Hashing if needed
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Roles Table
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  role_name VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Permissions Table
CREATE TABLE IF NOT EXISTS permissions (
  id SERIAL PRIMARY KEY,
  permission_name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Role-Permissions Mapping
CREATE TABLE IF NOT EXISTS role_permissions (
  id SERIAL PRIMARY KEY,
  role_id INT REFERENCES roles(id) ON DELETE CASCADE,
  permission_id INT REFERENCES permissions(id) ON DELETE CASCADE,
  UNIQUE(role_id, permission_id)
);

-- Profiles Table (links to Supabase auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role_id INT REFERENCES roles(id) DEFAULT 2,
  first_name TEXT,
  middle_name TEXT,
  last_name TEXT,
  civil_status TEXT CHECK (civil_status IN ('single', 'married', 'divorced', 'widowed')),
  current_location TEXT,
  current_country TEXT,
  batch_year INT,
  program TEXT,
  major TEXT,
  honors TEXT,
  phone TEXT,
  alternate_email TEXT,
  bio TEXT,
  photo_url TEXT,
  privacy_consent BOOLEAN DEFAULT TRUE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cohort Registry
CREATE TABLE IF NOT EXISTS cohort_registry (
  id SERIAL PRIMARY KEY,
  cohort_name VARCHAR(100) NOT NULL,
  batch_year INT NOT NULL,
  program VARCHAR(100) NOT NULL,
  campus VARCHAR(100),
  department VARCHAR(100),
  total_graduates INT,
  import_file_name VARCHAR(255),
  import_date TIMESTAMPTZ,
  verification_status TEXT CHECK (verification_status IN ('pending', 'verified', 'rejected')) DEFAULT 'pending',
  verified_by UUID REFERENCES auth.users(id),
  verification_date TIMESTAMPTZ,
  verification_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (batch_year, program, campus)
);

-- Cohort Members
CREATE TABLE IF NOT EXISTS cohort_members (
  id SERIAL PRIMARY KEY,
  cohort_id INT REFERENCES cohort_registry(id) ON DELETE CASCADE,
  alumni_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('enrolled', 'graduated', 'incomplete')) DEFAULT 'graduated',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (cohort_id, alumni_id)
);

-- Announcements
CREATE TABLE IF NOT EXISTS announcements (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Jobs
CREATE TABLE IF NOT EXISTS jobs (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  company VARCHAR(150),
  description TEXT,
  location VARCHAR(100),
  salary_range VARCHAR(50),
  posted_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Surveys
CREATE TABLE IF NOT EXISTS surveys (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

-- Survey Responses
CREATE TABLE IF NOT EXISTS survey_responses (
  id SERIAL PRIMARY KEY,
  survey_id INT REFERENCES surveys(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  response JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tracer Survey Template
CREATE TABLE IF NOT EXISTS tracer_survey_template (
  id SERIAL PRIMARY KEY,
  survey_version INT NOT NULL DEFAULT 1,
  language VARCHAR(10) DEFAULT 'en',
  status TEXT CHECK (status IN ('draft', 'active', 'archived')) DEFAULT 'draft',
  description TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE RESTRICT,
  approved_by UUID REFERENCES auth.users(id),
  approval_date TIMESTAMPTZ,
  effective_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (survey_version, language)
);

-- Tracer Survey Questions
CREATE TABLE IF NOT EXISTS tracer_survey_questions (
  id SERIAL PRIMARY KEY,
  template_id INT REFERENCES tracer_survey_template(id) ON DELETE CASCADE,
  question_number INT NOT NULL,
  question_text TEXT NOT NULL,
  field_name VARCHAR(100),
  question_type TEXT CHECK (question_type IN ('text', 'textarea', 'radio', 'checkbox', 'select', 'date')) NOT NULL,
  question_options JSONB,
  is_required BOOLEAN DEFAULT TRUE,
  skip_logic JSONB,
  display_order INT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tracer Survey Instances
CREATE TABLE IF NOT EXISTS tracer_survey_instances (
  id SERIAL PRIMARY KEY,
  template_id INT REFERENCES tracer_survey_template(id) ON DELETE RESTRICT,
  cohort_id INT REFERENCES cohort_registry(id) ON DELETE CASCADE,
  survey_name VARCHAR(200) NOT NULL,
  status TEXT CHECK (status IN ('draft', 'active', 'closed', 'archived')) DEFAULT 'active',
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  reminder_sent BOOLEAN DEFAULT FALSE,
  last_reminder_date TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tracer Survey Responses
CREATE TABLE IF NOT EXISTS tracer_survey_responses (
  id SERIAL PRIMARY KEY,
  survey_instance_id INT REFERENCES tracer_survey_instances(id) ON DELETE CASCADE,
  alumni_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  employment_status TEXT CHECK (employment_status IN ('employed', 'self-employed', 'unemployed', 'not-seeking', 'further-studies')),
  current_job_title VARCHAR(150),
  current_company VARCHAR(150),
  current_industry VARCHAR(100),
  employment_type TEXT CHECK (employment_type IN ('full-time', 'part-time', 'contract', 'freelance')),
  job_match_skills TEXT,
  job_match_program TEXT CHECK (job_match_program IN ('very-relevant', 'relevant', 'somewhat-relevant', 'not-relevant')),
  further_studies TEXT CHECK (further_studies IN ('none', 'pursuing', 'completed')) DEFAULT 'none',
  further_studies_level VARCHAR(100),
  further_studies_institution VARCHAR(150),
  further_studies_program VARCHAR(150),
  has_license BOOLEAN DEFAULT FALSE,
  license_name VARCHAR(100),
  license_date DATE,
  skills_relevance_rating INT,
  skills_gap_text TEXT,
  skills_recommended TEXT,
  satisfaction_rating INT,
  program_relevance_rating INT,
  overall_comments TEXT,
  response_status TEXT CHECK (response_status IN ('in-progress', 'submitted', 'abandoned')) DEFAULT 'in-progress',
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (survey_instance_id, alumni_id)
);

-- Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id INT,
  old_values JSONB,
  new_values JSONB,
  ip_address VARCHAR(45),
  user_agent VARCHAR(255),
  status TEXT CHECK (status IN ('success', 'failure')) DEFAULT 'success',
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed Data
INSERT INTO roles (role_name, description) VALUES
('Administrator', 'Full system access and management'),
('Alumni', 'Alumni member - can complete surveys and manage profile'),
('Program Chair', 'Program-level access and reporting'),
('Career/Placement Office', 'Career and employment tracking'),
('Registrar/QA Office', 'Registry management and verification'),
('Encoder', 'Data entry personnel for batch imports')
ON CONFLICT (role_name) DO NOTHING;

INSERT INTO permissions (permission_name, description) VALUES
('manage_users', 'Create, update, delete users'),
('manage_roles', 'Manage user roles and permissions'),
('view_audit_logs', 'View system audit logs'),
('import_cohorts', 'Import graduate batches'),
('verify_cohorts', 'Verify and approve graduate cohorts'),
('manage_surveys', 'Create and manage tracer surveys'),
('send_surveys', 'Send surveys to alumni'),
('view_reports', 'View survey responses and reports'),
('edit_own_profile', 'Edit personal profile'),
('view_own_profile', 'View personal profile')
ON CONFLICT (permission_name) DO NOTHING;

-- Map Administrator Permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p WHERE r.role_name = 'Administrator'
ON CONFLICT DO NOTHING;

-- Map Alumni Permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p 
WHERE r.role_name = 'Alumni' AND p.permission_name IN ('edit_own_profile', 'view_own_profile')
ON CONFLICT DO NOTHING;
