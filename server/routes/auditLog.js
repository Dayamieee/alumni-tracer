const express = require('express');
const supabase = require('../config/supabase');
const { verifyToken, checkPermission } = require('../middleware/auth');

const router = express.Router();

// Get all audit logs (paginated)
router.get('/', verifyToken, checkPermission('view_audit_logs'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data: logs, count, error } = await supabase
      .from('audit_logs')
      .select('*, profiles:user_id(first_name, last_name)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) throw error;

    res.json({
      logs,
      pagination: {
        page,
        limit,
        total: count,
        pages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch audit logs', details: error.message });
  }
});

// Get audit logs by user
router.get('/user/:userId', verifyToken, checkPermission('view_audit_logs'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data: logs, count, error } = await supabase
      .from('audit_logs')
      .select('*', { count: 'exact' })
      .eq('user_id', req.params.userId)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) throw error;

    res.json({
      logs,
      pagination: {
        page,
        limit,
        total: count,
        pages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user audit logs', details: error.message });
  }
});

// Get audit logs by entity
router.get('/entity/:entityType/:entityId', verifyToken, checkPermission('view_audit_logs'), async (req, res) => {
  try {
    const { data: logs, error } = await supabase
      .from('audit_logs')
      .select('*, profiles:user_id(first_name, last_name)')
      .eq('entity_type', req.params.entityType)
      .eq('entity_id', req.params.entityId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ logs });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch entity audit logs', details: error.message });
  }
});

// Get audit logs by action
router.get('/action/:action', verifyToken, checkPermission('view_audit_logs'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data: logs, count, error } = await supabase
      .from('audit_logs')
      .select('*, profiles:user_id(first_name, last_name)', { count: 'exact' })
      .ilike('action', `%${req.params.action}%`)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) throw error;

    res.json({
      logs,
      pagination: {
        page,
        limit,
        total: count,
        pages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch action audit logs', details: error.message });
  }
});

// Manual audit log creation
router.post('/', verifyToken, async (req, res) => {
  try {
    const { action, entity_type, entity_id, old_values, new_values } = req.body;

    if (!action || !entity_type) {
      return res.status(400).json({ error: 'action and entity_type are required' });
    }

    const { error } = await supabase.from('audit_logs').insert([{
      user_id: req.user.id,
      action,
      entity_type,
      entity_id: entity_id || null,
      old_values,
      new_values,
      ip_address: req.ip,
      user_agent: req.get('user-agent'),
      status: 'success'
    }]);

    if (error) throw error;

    res.status(201).json({ message: 'Audit log created successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create audit log', details: error.message });
  }
});

module.exports = router;

