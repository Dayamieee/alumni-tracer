const supabase = require('../config/supabase');

// Middleware to verify Supabase session and attach user to request
exports.verifyToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return res.status(401).json({ error: 'Invalid or expired token', details: error?.message });
    }

    // Fetch user's profile and role
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*, roles(role_name)')
      .eq('id', user.id)
      .single();

    if (profileError) {
      return res.status(401).json({ error: 'User profile not found' });
    }

    req.user = { ...user, ...profile, role_name: profile.roles?.role_name };
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Authentication failed', details: error.message });
  }
};

// Middleware to check if user has specific permission
exports.checkPermission = (permissionName) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'User not authenticated' });
      }

      // Check if role has permission
      const { data: permission, error } = await supabase
        .from('role_permissions')
        .select('id')
        .eq('role_id', req.user.role_id)
        .innerJoin('permissions', 'permission_id', 'id')
        .eq('permissions.permission_name', permissionName)
        .single();

      if (error || !permission) {
        return res.status(403).json({ 
          error: 'Insufficient permissions',
          required_permission: permissionName 
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({ error: 'Permission check failed', details: error.message });
    }
  };
};

// Middleware to check if user has specific role
exports.checkRole = (roleNames) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'User not authenticated' });
      }

      const rolesArray = Array.isArray(roleNames) ? roleNames : [roleNames];

      if (!rolesArray.includes(req.user.role_name)) {
        return res.status(403).json({ 
          error: 'Insufficient role access',
          required_roles: rolesArray,
          current_role: req.user.role_name
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({ error: 'Role check failed', details: error.message });
    }
  };
};

// Middleware to log audit trail
exports.auditLog = async (req, res, next) => {
  res.on('finish', async () => {
    try {
      const userId = req.user?.id || null;
      const action = `${req.method} ${req.path}`;
      const entityType = req.path.split('/')[2] || 'unknown';
      const entityId = req.params.id || null;

      await supabase.from('audit_logs').insert([{
        user_id: userId,
        action: action,
        entity_type: entityType,
        entity_id: entityId ? parseInt(entityId) : null,
        ip_address: req.ip,
        user_agent: req.get('user-agent'),
        status: res.statusCode < 400 ? 'success' : 'failure'
      }]);
    } catch (error) {
      console.error('Audit log error:', error);
    }
  });
  
  next();
};

