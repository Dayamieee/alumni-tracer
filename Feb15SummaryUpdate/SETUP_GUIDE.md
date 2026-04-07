# Alumni Tracer Study Information System - Setup & Migration Guide

## Overview
This system implements 4 core modules for alumni tracking:
1. **User & Access Management** - Role-based access control, permissions, audit logging
2. **Alumni Profile Management** - Enhanced alumni records with detailed information
3. **Graduation & Cohort Registry** - Graduate batch import and verification
4. **Institutional Alumni Tracer Survey** - Single approved survey form for all colleges

---

## Database Migration Steps

### Step 1: Backup Current Database (Optional but Recommended)
```sql
-- In MySQL Workbench, run a backup first
-- Backup > Backup Options > Select alumni_tracer database
```

### Step 2: Apply New Database Schema

1. Open **MySQL Workbench**
2. Open file: `server/database_schema.sql`
3. Execute the entire script

This will:
- Create new tables with enhanced structure
- Drop old tables and recreate them
- Insert default roles and permissions
- Create admin user

**Note:** The script uses `DROP TABLE IF EXISTS`, so existing data will be lost. If you need to preserve data, backup first or extract INSERT statements.

### Step 3: Verify Database

After running the schema, verify the following tables exist:
```
- users (updated with roleId, account_status, last_login)
- profiles (enhanced with more fields)
- roles (new)
- permissions (new)
- role_permissions (new)
- cohort_registry (new)
- cohort_members (new)
- tracer_survey_template (new)
- tracer_survey_questions (new)
- tracer_survey_instances (new)
- tracer_survey_responses (new)
- audit_logs (new)
- announcements (backward compatible)
- jobs (backward compatible)
- surveys (backward compatible)
- survey_responses (backward compatible)
```

---

## Backend Configuration

### Step 1: Install Dependencies
```bash
npm install
```

This will install all required packages including the new `jsonwebtoken` for JWT authentication.

### Step 2: Update Environment Variables

Your `.env` file should now include:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password_here
DB_NAME=alumni_tracer
DB_PORT=3306
SERVER_PORT=5000
JWT_SECRET=alumni-tracer-secret-key-2026-change-in-production
```

**IMPORTANT:** Change `JWT_SECRET` to a strong, unique value in production!

### Step 3: Start the Server

```bash
npm start
# or for development with auto-restart:
npx nodemon server/server.js
```

Server will run on `http://localhost:5000`

---

## API Endpoints Overview

### Authentication Routes (`/api/auth`)
- `POST /signup` - Register new user
- `POST /login` - Login and receive JWT token
- `POST /verify-token` - Verify JWT token validity
- `POST /logout` - Logout (frontend cleanup)

### Role & Permission Management (`/api/role-permissions`)
- `GET /roles` - List all roles with permissions (Admin only)
- `GET /roles/:id` - Get role details
- `POST /roles` - Create new role (Admin only)
- `PUT /roles/:id` - Update role (Admin only)
- `GET /permissions` - List all permissions
- `POST /role-permissions` - Assign permission to role (Admin only)
- `DELETE /role-permissions/:roleId/:permissionId` - Revoke permission (Admin only)
- `GET /my-permissions` - Get current user's permissions

### Audit Logs (`/api/audit-logs`)
- `GET /` - Get all audit logs (paginated)
- `GET /user/:userId` - Get user's audit logs
- `GET /entity/:entityType/:entityId` - Get entity audit logs
- `GET /action/:action` - Get logs by action
- `GET /summary/stats` - Get audit summary statistics
- `POST /` - Manually create audit log

### Alumni Profiles (`/api/alumni-profiles`)
- `GET /` - List all alumni profiles (paginated)
- `GET /me` - Get own profile
- `GET /:userId` - Get specific alumni profile
- `PUT /me` - Update own profile
- `PUT /:userId` - Update alumni profile (Admin only)
- `DELETE /:userId` - Delete alumni profile (Admin only)
- `GET /stats/summary` - Get profile statistics

### Cohort Registry (`/api/cohort-registry`)
- `GET /` - List cohorts (paginated, with filters)
- `GET /:id` - Get cohort with members
- `POST /` - Create new cohort
- `POST /:id/members/bulk` - Bulk import members from CSV/Excel
- `POST /:id/members` - Add single member
- `DELETE /:cohortId/members/:memberId` - Remove member from cohort
- `PUT /:id/verify` - Verify cohort (Registrar only)
- `PUT /:id` - Update cohort details
- `DELETE /:id` - Delete cohort

### Tracer Survey (`/api/tracer-survey`)

**Survey Templates:**
- `GET /templates` - List all survey templates
- `GET /templates/:id` - Get template with questions
- `POST /templates` - Create new template (Admin/Program Chair)
- `POST /templates/:templateId/questions` - Add question to template
- `PUT /templates/:id/approve` - Approve template for use

**Survey Instances:**
- `GET /instances` - List survey instances (paginated)
- `GET /instances/:id` - Get instance with response stats
- `POST /instances` - Create survey instance (send to alumni)
- `PUT /instances/:id` - Update instance status
- `PUT /instances/:id/close` - Close survey

**Survey Responses:**
- `GET /my-response/:surveyInstanceId` - Get own response
- `POST /responses` - Submit/update survey response (Alumni)
- `GET /instances/:instanceId/responses` - Get all responses (Admin/Program Chair)
- `GET /instances/:instanceId/analytics` - Get response analytics

---

## Default Roles & Permissions

### Roles:
1. **Administrator** - Full system access
2. **Alumni** - Can complete surveys, manage own profile
3. **Program Chair** - Program-level access, survey management, reporting
4. **Career/Placement Office** - Career tracking
5. **Registrar/QA Office** - Registry management, cohort verification
6. **Encoder** - Data entry for batch imports

### Permissions:
- `manage_users` - Create, update, delete users
- `manage_roles` - Manage roles and permissions
- `view_audit_logs` - View system audit logs
- `import_cohorts` - Import graduate batches
- `verify_cohorts` - Verify cohorts
- `manage_surveys` - Create and manage surveys
- `send_surveys` - Send surveys to alumni
- `view_reports` - View responses and reports
- `edit_own_profile` - Edit personal profile
- `view_own_profile` - View personal profile

---

## Frontend Integration

### Updated API Helper (`js/api.js`)

The API helper should include new classes for:
- `RolePermissionAPI` - Role and permission management
- `AuditLogAPI` - Audit log viewing
- `CohortAPI` - Cohort registry operations
- `TracerSurveyAPI` - Survey management and responses
- `AlumniProfileAPI` - Enhanced alumni profile management

### Required Frontend Pages

Create the following pages (in `html/` or root):
1. **adminDashboard.html** - For administrators and program chairs
2. **cohortManagement.html** - For registrar/encoders
3. **surveyManagement.html** - For survey creators/admins
4. **surveyResponse.html** - For alumni to complete surveys
5. **auditDashboard.html** - For viewing audit logs
6. **roleMgmt.html** - For managing roles and permissions

---

## Testing the New System

### 1. Test Authorization

```bash
# Signup as new alumni
POST http://localhost:5000/api/auth/signup
{
  "name": "John Doe",
  "email": "john@alumni.com",
  "password": "password123"
}

# Login
POST http://localhost:5000/api/auth/login
{
  "email": "john@alumni.com",
  "password": "password123"
}

# Save the token from response, use in Authorization header:
Authorization: Bearer <token>
```

### 2. Test Cohort Operations

```bash
# Create cohort
POST http://localhost:5000/api/cohort-registry
Authorization: Bearer <admin_token>
{
  "cohort_name": "BS Computer Science 2023",
  "batch_year": 2023,
  "program": "Bachelor of Science in Computer Science",
  "campus": "Main Campus",
  "department": "College of Engineering"
}

# Bulk import alumni
POST http://localhost:5000/api/cohort-registry/1/members/bulk
Authorization: Bearer <admin_token>
{
  "members": [
    {"name": "John Doe", "email": "john@alumni.com", "batch_year": 2023, "program": "BS Computer Science"},
    {"name": "Jane Smith", "email": "jane@alumni.com", "batch_year": 2023, "program": "BS Computer Science"}
  ]
}
```

### 3. Test Survey Operations

```bash
# Create survey template
POST http://localhost:5000/api/tracer-survey/templates
Authorization: Bearer <admin_token>
{
  "survey_version": 1,
  "language": "en",
  "description": "Institutional Alumni Tracer Survey 2026"
}

# Create survey instance
POST http://localhost:5000/api/tracer-survey/instances
Authorization: Bearer <admin_token>
{
  "templateId": 1,
  "cohortId": 1,
  "survey_name": "CS 2023 Cohort Survey",
  "start_date": "2026-02-15",
  "end_date": "2026-03-15"
}

# Submit survey response (as alumni)
POST http://localhost:5000/api/tracer-survey/responses
Authorization: Bearer <alumni_token>
{
  "surveyInstanceId": 1,
  "employment_status": "employed",
  "current_job_title": "Software Engineer",
  "current_company": "Tech Corp",
  "employment_type": "full-time",
  "satisfaction_rating": 5
}
```

---

## Next Steps

1. **Update Frontend**: Create new pages and update API helpers for module interaction
2. **Add CSV Import**: Enhance cohort bulk import with CSV file upload
3. **Testing**: Test all role-based access controls
4. **Deployment**: Update production environment variables and JWT secret
5. **Documentation**: Create user guides for each role

---

## Troubleshooting

### "Unknown column" errors
- Ensure database schema was fully executed
- Check that all new tables were created

### JWT token errors
- Verify JWT_SECRET is set in .env
- Check token expiration (7 days default)
- Ensure Authorization header format: `Bearer <token>`

### Permission denied errors
- Verify user has correct role assigned
- Check role-permissions mapping in database
- Review audit logs to see what permission was denied

### Database connection errors
- Verify .env credentials match MySQL Workbench
- Ensure MySQL server is running
- Check port 3306 is accessible

---

For more information, see project README.md
