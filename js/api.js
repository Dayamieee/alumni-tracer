// Initialize Supabase Client
const SUPABASE_URL = 'sb_publishable_zq6K7QFmGpFSt_yB9O--nw_AeIJldmk'; // Project URL
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind1aWN1YXN4Zm5va3NiaHZpbnZzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1Nzg2NzUsImV4cCI6MjA5MTE1NDY3NX0.d7wJhyOqeqG_lKtqeRSe9c5dc71Ecj6ZQN8sqaRCJSU';

// Helper to get supabase from window (CDN load)
function getSupabase() {
  return window.supabase || (typeof supabase !== 'undefined' ? supabase : null);
}

// Ensure Supabase is available before creating the client
const _supabase = getSupabase() ? getSupabase().createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

if (!_supabase) {
  console.error('Supabase script not loaded. Please check your internet connection or the script tag in your HTML.');
}

// Helper for Supabase calls
async function sbCall(promise) {
  if (!_supabase) throw new Error('Supabase client not initialized');
  const { data, error } = await promise;
  if (error) {
    console.error('Supabase Error:', error);
    throw new Error(error.message);
  }
  return data;
}

// ============= AUTH API =============
const AuthAPI = {
  signup: async (name, email, password, role = 'Alumni') => {
    const { data, error } = await _supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } }
    });
    if (error) throw error;

    // Default Role ID (Alumni)
    const roleId = 2; // Assuming 2 is the Alumni role in your schema

    // Create Profile in the 'profiles' table
    if (data.user) {
      await _supabase.from('profiles').insert([{
        id: data.user.id,
        first_name: name.split(' ')[0],
        last_name: name.split(' ').slice(1).join(' '),
        role_id: roleId,
        privacy_consent: true,
        email: email
      }]);
    }

    return data;
  },

  login: async (email, password) => {
    const { data, error } = await _supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;

    if (!data.session) {
      throw new Error("No session returned from login");
    }

    // Fetch user's profile and role name
    const { data: profile } = await _supabase
      .from('profiles')
      .select('*, roles(role_name)')
      .eq('id', data.user.id)
      .single();

    const userData = {
      id: data.user.id,
      name: profile ? `${profile.first_name} ${profile.last_name || ''}` : data.user.email,
      email: data.user.email,
      role_id: profile ? profile.role_id : null,
      role_name: profile?.roles?.role_name || 'Alumni'
    };

    return { token: data.session.access_token, user: userData };
  },

  verifyToken: async () => {
    if (!_supabase) return null;
    const { data: { user }, error } = await _supabase.auth.getUser();
    if (error) throw error;
    return user;
  },

  logout: () => _supabase ? _supabase.auth.signOut() : Promise.resolve()
};

// ============= PROFILES API =============
const ProfileAPI = {
  getProfile: (userId) => sbCall(_supabase.from('profiles').select('*').eq('id', userId).single()),
  updateProfile: (userId, profileData) => sbCall(_supabase.from('profiles').upsert({ id: userId, ...profileData, updated_at: new Date() }).select())
};

// ============= ANNOUNCEMENTS API =============
const AnnouncementAPI = {
  getAll: () => sbCall(_supabase.from('announcements').select('*, profiles:created_by(first_name, last_name)').order('created_at', { ascending: false })),
  getById: (id) => sbCall(_supabase.from('announcements').select('*, profiles:created_by(first_name, last_name)').eq('id', id).single()),
  create: (title, content, createdBy) => sbCall(_supabase.from('announcements').insert([{ title, content, created_by: createdBy }]).select()),
  update: (id, title, content) => sbCall(_supabase.from('announcements').update({ title, content }).eq('id', id).select()),
  delete: (id) => sbCall(_supabase.from('announcements').delete().eq('id', id))
};

// ============= JOBS API =============
const JobAPI = {
  getAll: () => sbCall(_supabase.from('jobs').select('*, profiles:posted_by(first_name, last_name)').order('created_at', { ascending: false })),
  getById: (id) => sbCall(_supabase.from('jobs').select('*, profiles:posted_by(first_name, last_name)').eq('id', id).single()),
  create: (title, company, description, location, salary_range, postedBy) => sbCall(_supabase.from('jobs').insert([{ title, company, description, location, salary_range, posted_by: postedBy }]).select()),
  update: (id, title, company, description, location, salary_range) => sbCall(_supabase.from('jobs').update({ title, company, description, location, salary_range }).eq('id', id).select()),
  delete: (id) => sbCall(_supabase.from('jobs').delete().eq('id', id))
};

// ============= SURVEYS API =============
const SurveyAPI = {
  getAll: () => sbCall(_supabase.from('surveys').select('*, profiles:created_by(first_name, last_name)').order('created_at', { ascending: false })),
  getById: (id) => sbCall(_supabase.from('surveys').select('*, profiles:created_by(first_name, last_name)').eq('id', id).single()),
  create: (title, description, createdBy, expiresAt) => sbCall(_supabase.from('surveys').insert([{ title, description, created_by: createdBy, expires_at: expiresAt }]).select()),
  submitResponse: (surveyId, userId, response) => sbCall(_supabase.from('survey_responses').insert([{ survey_id: surveyId, user_id: userId, response }]).select()),
  getResponses: (surveyId) => sbCall(_supabase.from('survey_responses').select('*, profiles:user_id(first_name, last_name)').eq('survey_id', surveyId)),
  delete: (id) => sbCall(_supabase.from('surveys').delete().eq('id', id))
};

// ============= LOCAL STORAGE HELPERS =============
const StorageAPI = {
  setCurrentUser: (user) => localStorage.setItem('currentUser', JSON.stringify(user)),
  getCurrentUser: () => JSON.parse(localStorage.getItem('currentUser')),
  setToken: (token) => localStorage.setItem('authToken', token),
  getToken: () => localStorage.getItem('authToken'),
  logout: () => {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('authToken');
  },
  isLoggedIn: () => !!localStorage.getItem('currentUser') && !!localStorage.getItem('authToken')
};

// ============= ALUMNI PROFILES API =============
const AlumniProfileAPI = {
  getAll: (page = 1, limit = 20, filters = {}) => {
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    let query = _supabase.from('profiles').select('*', { count: 'exact' });
    if (filters.program) query = query.eq('program', filters.program);
    if (filters.batch_year) query = query.eq('batch_year', filters.batch_year);
    return sbCall(query.order('last_name').range(from, to));
  },
  getOwn: () => sbCall(_supabase.from('profiles').select('*').eq('id', StorageAPI.getCurrentUser()?.id).single()),
  getById: (userId) => sbCall(_supabase.from('profiles').select('*').eq('id', userId).single()),
  updateOwn: (profileData) => sbCall(_supabase.from('profiles').upsert({ id: StorageAPI.getCurrentUser()?.id, ...profileData, updated_at: new Date() }).select()),
  updateById: (userId, profileData) => sbCall(_supabase.from('profiles').update({ ...profileData, updated_at: new Date() }).eq('id', userId).select()),
  delete: (userId) => sbCall(_supabase.from('profiles').delete().eq('id', userId))
};

// ============= ROLE & PERMISSION API =============
const RolePermissionAPI = {
  getAllRoles: () => sbCall(_supabase.from('roles').select('*, role_permissions(permissions(*))').order('role_name')),
  getRoleById: (id) => sbCall(_supabase.from('roles').select('*, role_permissions(permissions(*))').eq('id', id).single()),
  createRole: (role_name, description) => sbCall(_supabase.from('roles').insert([{ role_name, description }]).select()),
  updateRole: (id, role_name, description) => sbCall(_supabase.from('roles').update({ role_name, description }).eq('id', id).select()),
  getAllPermissions: () => sbCall(_supabase.from('permissions').select('*').order('permission_name')),
  getMyPermissions: () => sbCall(_supabase.from('role_permissions').select('permissions(*)').eq('role_id', StorageAPI.getCurrentUser()?.role_id)),
  assignPermission: (roleId, permissionId) => sbCall(_supabase.from('role_permissions').insert([{ role_id: roleId, permission_id: permissionId }]).select()),
  revokePermission: (roleId, permissionId) => sbCall(_supabase.from('role_permissions').delete().eq('role_id', roleId).eq('permission_id', permissionId))
};


// ============= AUDIT LOG API =============
const AuditLogAPI = {
  getAll: (page = 1, limit = 20) => sbCall(_supabase.from('audit_logs').select('*', { count: 'exact' }).range((page - 1) * limit, page * limit - 1)),
  getByUser: (userId, page = 1, limit = 20) => sbCall(_supabase.from('audit_logs').select('*', { count: 'exact' }).eq('user_id', userId).range((page - 1) * limit, page * limit - 1)),
  createLog: (action, entity_type, entity_id, old_values, new_values) => sbCall(_supabase.from('audit_logs').insert([{ action, entity_type, entity_id, old_values, new_values }]).select())
};

// ============= COHORT REGISTRY API =============
const CohortAPI = {
  getAll: (page = 1, limit = 20, filters = {}) => {
    let query = _supabase.from('cohorts').select('*', { count: 'exact' });
    if (filters.batch_year) query = query.eq('batch_year', filters.batch_year);
    if (filters.program) query = query.eq('program', filters.program);
    return sbCall(query.range((page - 1) * limit, page * limit - 1));
  },
  getById: (id) => sbCall(_supabase.from('cohorts').select('*').eq('id', id).single()),
  create: (cohort_name, batch_year, program, campus, department, total_graduates) => sbCall(_supabase.from('cohorts').insert([{ cohort_name, batch_year, program, campus, department, total_graduates }]).select()),
  update: (id, cohort_name, campus, department, total_graduates) => sbCall(_supabase.from('cohorts').update({ cohort_name, campus, department, total_graduates }).eq('id', id).select()),
  delete: (id) => sbCall(_supabase.from('cohorts').delete().eq('id', id))
};

// ============= TRACER SURVEY API =============
const TracerSurveyAPI = {
  getAllTemplates: () => sbCall(_supabase.from('tracer_survey_templates').select('*')),
  getTemplateById: (id) => sbCall(_supabase.from('tracer_survey_templates').select('*, tracer_survey_questions(*)').eq('id', id).single()),
  getAllInstances: (page = 1, limit = 20, filters = {}) => {
    let query = _supabase.from('tracer_survey_instances').select('*', { count: 'exact' });
    if (filters.status) query = query.eq('status', filters.status);
    return sbCall(query.range((page - 1) * limit, page * limit - 1));
  },
  getOwnResponse: (surveyInstanceId) => sbCall(_supabase.from('tracer_survey_responses').select('*').eq('instance_id', surveyInstanceId).eq('user_id', StorageAPI.getCurrentUser()?.id).single()),

  submitResponse: (surveyInstanceId, responseData) =>
    sbCall(_supabase.from('tracer_survey_responses').insert([{ 
      instance_id: surveyInstanceId, 
      user_id: StorageAPI.getCurrentUser()?.id, 
      response_data: responseData 
    }]).select()),

  getInstanceResponses: (instanceId, page = 1, limit = 20) => {
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    return sbCall(_supabase.from('tracer_survey_responses').select('*, profiles:user_id(first_name, last_name)', { count: 'exact' }).eq('instance_id', instanceId).range(from, to));
  },

// Expose APIs globally
window.StorageAPI = StorageAPI;
window.AuthAPI = AuthAPI;
window.ProfileAPI = ProfileAPI;
window.AnnouncementAPI = AnnouncementAPI;
window.JobAPI = JobAPI;
window.SurveyAPI = SurveyAPI;
window.AlumniProfileAPI = AlumniProfileAPI;
window.RolePermissionAPI = RolePermissionAPI;
window.AuditLogAPI = AuditLogAPI;
window.CohortAPI = CohortAPI;
window.TracerSurveyAPI = TracerSurveyAPI;
