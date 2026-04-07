const express = require('express');
const supabase = require('../config/supabase');

const router = express.Router();

// Sign Up
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Please provide name, email, and password' });
    }

    // Sign up with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name }
      }
    });

    if (authError) throw authError;

    const userId = authData.user.id;

    // Get role ID
    const { data: roleData, error: roleError } = await supabase
      .from('roles')
      .select('id')
      .eq('role_name', role || 'Alumni')
      .single();

    const roleId = roleData ? roleData.id : 2;

    // Create profile in our public table
    const { error: profileError } = await supabase
      .from('profiles')
      .insert([{
        id: userId,
        first_name: name.split(' ')[0],
        last_name: name.split(' ').slice(1).join(' '),
        role_id: roleId,
        privacy_consent: true
      }]);

    if (profileError) throw profileError;

    res.status(201).json({ 
      message: 'User created successfully. Please check your email for verification.',
      userId: userId,
      email: email
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error during signup', details: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide email and password' });
    }

    // Sign in with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (authError) return res.status(401).json({ error: 'Invalid email or password' });

    // Fetch user's profile and role
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*, roles(role_name)')
      .eq('id', authData.user.id)
      .single();

    if (profileError) {
      return res.status(401).json({ error: 'User profile not found' });
    }

    res.json({
      message: 'Login successful',
      token: authData.session.access_token,
      user: {
        id: authData.user.id,
        name: profile.first_name + ' ' + (profile.last_name || ''),
        email: authData.user.email,
        role_id: profile.role_id,
        role_name: profile.roles?.role_name
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error during login', details: error.message });
  }
});

// Verify Token
router.post('/verify-token', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*, roles(role_name)')
      .eq('id', user.id)
      .single();

    if (profileError) {
      return res.status(401).json({ error: 'User not found' });
    }

    res.json({
      valid: true,
      user: {
        ...user,
        role_name: profile.roles?.role_name
      }
    });
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token', details: error.message });
  }
});

// Logout
router.post('/logout', async (req, res) => {
  await supabase.auth.signOut();
  res.json({ message: 'Logout successful' });
});

module.exports = router;

