const express = require('express');
const supabase = require('../config/supabase');
const { verifyToken, checkPermission } = require('../middleware/auth');

const router = express.Router();

// Get all alumni profiles (Admin/Program Chair)
router.get('/', verifyToken, checkPermission('view_reports'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    const { program, batch_year } = req.query;

    let query = supabase
      .from('profiles')
      .select('*', { count: 'exact' });

    if (program) {
      query = query.eq('program', program);
    }

    if (batch_year) {
      query = query.eq('batch_year', batch_year);
    }

    const { data: profiles, count, error } = await query
      .order('last_name', { ascending: true })
      .order('first_name', { ascending: true })
      .range(from, to);

    if (error) throw error;

    res.json({
      profiles,
      pagination: {
        page,
        limit,
        total: count,
        pages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch profiles', details: error.message });
  }
});

// Get user's own profile
router.get('/me', verifyToken, async (req, res) => {
  try {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.user.id)
      .single();

    if (error) return res.status(404).json({ error: 'Profile not found' });

    res.json({ profile });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch profile', details: error.message });
  }
});

// Get specific alumni profile
router.get('/:userId', verifyToken, async (req, res) => {
  try {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.params.userId)
      .single();

    if (error) return res.status(404).json({ error: 'Profile not found' });

    res.json({ profile });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch profile', details: error.message });
  }
});

// Update own profile (Alumni)
router.put('/me', verifyToken, async (req, res) => {
  try {
    const profileData = {
      ...req.body,
      id: req.user.id,
      updated_at: new Date()
    };

    const { data, error } = await supabase
      .from('profiles')
      .upsert(profileData)
      .select();

    if (error) throw error;

    res.json({ message: 'Profile updated successfully', profile: data[0] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update profile', details: error.message });
  }
});

// Update specific alumni profile (Admin only)
router.put('/:userId', verifyToken, checkPermission('manage_users'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update({
        ...req.body,
        updated_at: new Date()
      })
      .eq('id', req.params.userId)
      .select();

    if (error) throw error;

    res.json({ message: 'Profile updated successfully', profile: data[0] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update profile', details: error.message });
  }
});

// Delete profile (Admin only)
router.delete('/:userId', verifyToken, checkPermission('manage_users'), async (req, res) => {
  try {
    const { error } = await supabase
      .from('profiles')
      .delete()
      .eq('id', req.params.userId);

    if (error) throw error;

    res.json({ message: 'Profile deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete profile', details: error.message });
  }
});

module.exports = router;

