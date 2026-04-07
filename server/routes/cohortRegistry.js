const express = require('express');
const supabase = require('../config/supabase');
const { verifyToken, checkPermission } = require('../middleware/auth');

const router = express.Router();

// Get all cohorts (paginated)
router.get('/', verifyToken, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    const { batch_year, program, status } = req.query;

    let query = supabase
      .from('cohort_registry')
      .select('*', { count: 'exact' });

    if (batch_year) {
      query = query.eq('batch_year', batch_year);
    }

    if (program) {
      query = query.eq('program', program);
    }

    if (status) {
      query = query.eq('verification_status', status);
    }

    const { data: cohorts, count, error } = await query
      .order('batch_year', { ascending: false })
      .order('program', { ascending: true })
      .range(from, to);

    if (error) throw error;

    res.json({
      cohorts,
      pagination: {
        page,
        limit,
        total: count,
        pages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch cohorts', details: error.message });
  }
});

// Get single cohort with members
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const { data: cohort, error: cohortError } = await supabase
      .from('cohort_registry')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (cohortError) return res.status(404).json({ error: 'Cohort not found' });

    const { data: members, error: membersError } = await supabase
      .from('cohort_members')
      .select('*, profiles:alumni_id(*)')
      .eq('cohort_id', req.params.id);

    if (membersError) throw membersError;

    res.json({
      cohort,
      members,
      member_count: members.length
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch cohort', details: error.message });
  }
});

// Create new cohort (Registrar/Encoder)
router.post('/', verifyToken, checkPermission('import_cohorts'), async (req, res) => {
  try {
    const { cohort_name, batch_year, program, campus, department, total_graduates } = req.body;

    if (!cohort_name || !batch_year || !program) {
      return res.status(400).json({ error: 'cohort_name, batch_year, and program are required' });
    }

    const { data, error } = await supabase
      .from('cohort_registry')
      .insert([{
        cohort_name,
        batch_year,
        program,
        campus,
        department,
        total_graduates,
        import_date: new Date()
      }])
      .select();

    if (error) throw error;

    res.status(201).json({
      message: 'Cohort created successfully',
      cohortId: data[0].id
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create cohort', details: error.message });
  }
});

// Add single member to cohort
router.post('/:id/members', verifyToken, checkPermission('import_cohorts'), async (req, res) => {
  try {
    const { alumni_id, status } = req.body;

    if (!alumni_id) {
      return res.status(400).json({ error: 'alumni_id is required' });
    }

    const { data, error } = await supabase
      .from('cohort_members')
      .insert([{
        cohort_id: req.params.id,
        alumni_id,
        status: status || 'graduated'
      }])
      .select();

    if (error) throw error;

    res.status(201).json({
      message: 'Member added to cohort successfully',
      id: data[0].id
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add member', details: error.message });
  }
});

// Remove member from cohort
router.delete('/:cohortId/members/:memberId', verifyToken, checkPermission('import_cohorts'), async (req, res) => {
  try {
    const { error } = await supabase
      .from('cohort_members')
      .delete()
      .eq('cohort_id', req.params.cohortId)
      .eq('id', req.params.memberId);

    if (error) throw error;

    res.json({ message: 'Member removed from cohort successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to remove member', details: error.message });
  }
});

// Verify cohort (Registrar only)
router.put('/:id/verify', verifyToken, checkPermission('verify_cohorts'), async (req, res) => {
  try {
    const { approval_status, verification_notes } = req.body;

    if (!approval_status || !['verified', 'rejected'].includes(approval_status)) {
      return res.status(400).json({ error: 'approval_status must be "verified" or "rejected"' });
    }

    const { error } = await supabase
      .from('cohort_registry')
      .update({
        verification_status: approval_status,
        verified_by: req.user.id,
        verification_date: new Date(),
        verification_notes: verification_notes || null
      })
      .eq('id', req.params.id);

    if (error) throw error;

    res.json({ message: `Cohort ${approval_status} successfully` });
  } catch (error) {
    res.status(500).json({ error: 'Failed to verify cohort', details: error.message });
  }
});

// Update cohort details
router.put('/:id', verifyToken, checkPermission('import_cohorts'), async (req, res) => {
  try {
    const { error } = await supabase
      .from('cohort_registry')
      .update({
        ...req.body,
        updated_at: new Date()
      })
      .eq('id', req.params.id);

    if (error) throw error;

    res.json({ message: 'Cohort updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update cohort', details: error.message });
  }
});

// Delete cohort
router.delete('/:id', verifyToken, checkPermission('import_cohorts'), async (req, res) => {
  try {
    const { error } = await supabase
      .from('cohort_registry')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;

    res.json({ message: 'Cohort deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete cohort', details: error.message });
  }
});

module.exports = router;

