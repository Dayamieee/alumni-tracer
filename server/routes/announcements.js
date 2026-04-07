const express = require('express');
const supabase = require('../config/supabase');

const router = express.Router();

// Get all announcements
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('announcements')
      .select('*, profiles:created_by(first_name, last_name)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single announcement
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from('announcements')
      .select('*, profiles:created_by(first_name, last_name)')
      .eq('id', id)
      .single();

    if (error) return res.status(404).json({ error: 'Announcement not found' });
    res.json(data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create announcement
router.post('/', async (req, res) => {
  try {
    const { title, content, created_by } = req.body;

    if (!title || !content || !created_by) {
      return res.status(400).json({ error: 'Please provide title, content, and created_by' });
    }

    const { data, error } = await supabase
      .from('announcements')
      .insert([{ title, content, created_by }])
      .select();

    if (error) throw error;
    res.status(201).json({ data: data[0], message: 'Announcement created' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update announcement
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content } = req.body;

    const { data, error } = await supabase
      .from('announcements')
      .update({ title, content })
      .eq('id', id)
      .select();

    if (error) throw error;
    res.json({ message: 'Announcement updated', data });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete announcement
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('announcements')
      .delete()
      .eq('id', id);

    if (error) throw error;
    res.json({ message: 'Announcement deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
