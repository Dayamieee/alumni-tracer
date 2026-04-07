const express = require('express');
const supabase = require('../config/supabase');
const { verifyToken, checkRole } = require('../middleware/auth');

const router = express.Router();

// Get all roles with their permissions
router.get('/roles', verifyToken, checkRole(['Administrator', 'Registrar/QA Office']), async (req, res) => {
  try {
    const { data: roles, error } = await supabase
      .from('roles')
      .select('*, role_permissions(permissions(*))')
      .order('role_name');

    if (error) throw error;

    res.json({ roles });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch roles', details: error.message });
  }
});

// Get single role with permissions
router.get('/roles/:id', verifyToken, async (req, res) => {
  try {
    const { data: role, error } = await supabase
      .from('roles')
      .select('*, role_permissions(permissions(*))')
      .eq('id', req.params.id)
      .single();

    if (error) return res.status(404).json({ error: 'Role not found' });

    res.json({ role });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch role', details: error.message });
  }
});

// Create new role (Admin only)
router.post('/roles', verifyToken, checkRole('Administrator'), async (req, res) => {
  try {
    const { role_name, description } = req.body;

    if (!role_name) {
      return res.status(400).json({ error: 'role_name is required' });
    }

    const { data, error } = await supabase
      .from('roles')
      .insert([{ role_name, description }])
      .select();

    if (error) throw error;

    res.status(201).json({
      message: 'Role created successfully',
      roleId: data[0].id
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create role', details: error.message });
  }
});

// Update role (Admin only)
router.put('/roles/:id', verifyToken, checkRole('Administrator'), async (req, res) => {
  try {
    const { role_name, description } = req.body;

    const { error } = await supabase
      .from('roles')
      .update({ role_name, description })
      .eq('id', req.params.id);

    if (error) throw error;

    res.json({ message: 'Role updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update role', details: error.message });
  }
});

// Get all permissions
router.get('/permissions', verifyToken, async (req, res) => {
  try {
    const { data: permissions, error } = await supabase
      .from('permissions')
      .select('*')
      .order('permission_name');

    if (error) throw error;

    res.json({ permissions });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch permissions', details: error.message });
  }
});

// Assign permission to role (Admin only)
router.post('/role-permissions', verifyToken, checkRole('Administrator'), async (req, res) => {
  try {
    const { role_id, permission_id } = req.body;

    if (!role_id || !permission_id) {
      return res.status(400).json({ error: 'role_id and permission_id are required' });
    }

    const { data, error } = await supabase
      .from('role_permissions')
      .insert([{ role_id, permission_id }])
      .select();

    if (error) throw error;

    res.status(201).json({
      message: 'Permission assigned to role successfully',
      id: data[0].id
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to assign permission', details: error.message });
  }
});

// Revoke permission from role (Admin only)
router.delete('/role-permissions/:roleId/:permissionId', verifyToken, checkRole('Administrator'), async (req, res) => {
  try {
    const { error } = await supabase
      .from('role_permissions')
      .delete()
      .eq('role_id', req.params.roleId)
      .eq('permission_id', req.params.permissionId);

    if (error) throw error;

    res.json({ message: 'Permission revoked from role successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to revoke permission', details: error.message });
  }
});

// Get user permissions
router.get('/my-permissions', verifyToken, async (req, res) => {
  try {
    const { data: permissions, error } = await supabase
      .from('role_permissions')
      .select('permissions(permission_name, description)')
      .eq('role_id', req.user.role_id);

    if (error) throw error;

    res.json({ permissions: permissions.map(p => p.permissions) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user permissions', details: error.message });
  }
});

module.exports = router;

