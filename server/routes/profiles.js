const express = require('express');
const supabase = require('../config/supabase');

const router = express.Router();

// Get user profile
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) return res.status(404).json({ error: 'Profile not found' });

    res.json(profile);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create or update profile
router.post('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { batch_year, program, phone, bio, photo_url } = req.body;

    const { data, error } = await supabase
      .from('profiles')
      .upsert({ 
        id: userId, 
        batch_year, 
        program, 
        phone, 
        bio, 
        photo_url,
        updated_at: new Date()
      })
      .select();

    if (error) throw error;

    res.json({ message: 'Profile saved successfully', data: data[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

module.exports = router;

