const express = require('express');
const supabase = require('../config/supabase');

const router = express.Router();

// Get all surveys
router.get('/', async (req, res) => {
  try {
    const { data: surveys, error } = await supabase
      .from('surveys')
      .select('*, profiles:created_by(first_name, last_name)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(surveys);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single survey
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: survey, error } = await supabase
      .from('surveys')
      .select('*, profiles:created_by(first_name, last_name)')
      .eq('id', id)
      .single();

    if (error) return res.status(404).json({ error: 'Survey not found' });

    res.json(survey);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create survey
router.post('/', async (req, res) => {
  try {
    const { title, description, created_by, expires_at } = req.body;

    if (!title || !created_by) {
      return res.status(400).json({ error: 'Please provide title and created_by' });
    }

    const { data, error } = await supabase
      .from('surveys')
      .insert([{ title, description, created_by, expires_at }])
      .select();

    if (error) throw error;

    res.status(201).json({ data: data[0], message: 'Survey created' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Submit survey response
router.post('/:id/response', async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id, response } = req.body;

    if (!user_id || !response) {
      return res.status(400).json({ error: 'Please provide user_id and response' });
    }

    const { data, error } = await supabase
      .from('survey_responses')
      .insert([{ survey_id: id, user_id, response }])
      .select();

    if (error) throw error;

    res.status(201).json({ data: data[0], message: 'Response submitted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get survey responses
router.get('/:id/responses', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: responses, error } = await supabase
      .from('survey_responses')
      .select('*, profiles:user_id(first_name, last_name)')
      .eq('survey_id', id);

    if (error) throw error;

    res.json(responses);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete survey
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('surveys')
      .delete()
      .eq('id', id);

    if (error) throw error;

    res.json({ message: 'Survey deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

