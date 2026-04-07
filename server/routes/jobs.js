const express = require('express');
const supabase = require('../config/supabase');

const router = express.Router();

// Get all jobs
router.get('/', async (req, res) => {
  try {
    const { data: jobs, error } = await supabase
      .from('jobs')
      .select('*, profiles:posted_by(first_name, last_name)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(jobs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single job
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: job, error } = await supabase
      .from('jobs')
      .select('*, profiles:posted_by(first_name, last_name)')
      .eq('id', id)
      .single();

    if (error) return res.status(404).json({ error: 'Job not found' });

    res.json(job);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create job
router.post('/', async (req, res) => {
  try {
    const { title, company, description, location, salary_range, posted_by } = req.body;

    if (!title || !posted_by) {
      return res.status(400).json({ error: 'Please provide title and posted_by' });
    }

    const { data, error } = await supabase
      .from('jobs')
      .insert([{ title, company, description, location, salary_range, posted_by }])
      .select();

    if (error) throw error;

    res.status(201).json({ data: data[0], message: 'Job posted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update job
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, company, description, location, salary_range } = req.body;

    const { data, error } = await supabase
      .from('jobs')
      .update({ title, company, description, location, salary_range, updated_at: new Date() })
      .eq('id', id)
      .select();

    if (error) throw error;

    res.json({ message: 'Job updated', data: data[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete job
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('jobs')
      .delete()
      .eq('id', id);

    if (error) throw error;

    res.json({ message: 'Job deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

