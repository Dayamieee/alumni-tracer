const express = require('express');
const supabase = require('../config/supabase');
const { verifyToken, checkPermission, checkRole } = require('../middleware/auth');

const router = express.Router();

// ======================== SURVEY TEMPLATES ========================

// Get all survey templates
router.get('/templates', verifyToken, async (req, res) => {
  try {
    const { data: templates, error } = await supabase
      .from('tracer_survey_template')
      .select('*, profiles:created_by(first_name, last_name), tracer_survey_questions(*)')
      .order('survey_version', { ascending: false });

    if (error) throw error;
    res.json({ templates });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch templates', details: error.message });
  }
});

// Get single template with all questions
router.get('/templates/:id', verifyToken, async (req, res) => {
  try {
    const { data: template, error } = await supabase
      .from('tracer_survey_template')
      .select('*, tracer_survey_questions(*)')
      .eq('id', req.params.id)
      .single();

    if (error) return res.status(404).json({ error: 'Template not found' });

    res.json({
      template,
      questions: template.tracer_survey_questions
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch template', details: error.message });
  }
});

// Create new survey template
router.post('/templates', verifyToken, checkPermission('manage_surveys'), async (req, res) => {
  try {
    const { survey_version, language, description } = req.body;

    if (!survey_version || !language) {
      return res.status(400).json({ error: 'survey_version and language are required' });
    }

    const { data, error } = await supabase
      .from('tracer_survey_template')
      .insert([{
        survey_version,
        language,
        description,
        created_by: req.user.id,
        status: 'draft'
      }])
      .select();

    if (error) throw error;

    res.status(201).json({
      message: 'Template created successfully',
      templateId: data[0].id
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create template', details: error.message });
  }
});

// Add question to template
router.post('/templates/:templateId/questions', verifyToken, checkPermission('manage_surveys'), async (req, res) => {
  try {
    const { question_number, question_text, field_name, question_type, question_options, is_required, skip_logic, display_order } = req.body;

    const { data, error } = await supabase
      .from('tracer_survey_questions')
      .insert([{
        template_id: req.params.templateId,
        question_number,
        question_text,
        field_name,
        question_type,
        question_options,
        is_required,
        skip_logic,
        display_order
      }])
      .select();

    if (error) throw error;

    res.status(201).json({
      message: 'Question added successfully',
      questionId: data[0].id
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add question', details: error.message });
  }
});

// ======================== SURVEY INSTANCES ========================

// Get all survey instances
router.get('/instances', verifyToken, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    const { status, cohortId } = req.query;

    let query = supabase
      .from('tracer_survey_instances')
      .select('*, cohort_registry(*), tracer_survey_template(*), profiles:created_by(first_name, last_name)', { count: 'exact' });

    if (status) query = query.eq('status', status);
    if (cohortId) query = query.eq('cohort_id', cohortId);

    const { data: instances, count, error } = await query
      .order('start_date', { ascending: false })
      .range(from, to);

    if (error) throw error;

    res.json({
      instances,
      pagination: {
        page,
        limit,
        total: count,
        pages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch instances', details: error.message });
  }
});

// Create survey instance
router.post('/instances', verifyToken, checkPermission('send_surveys'), async (req, res) => {
  try {
    const { template_id, cohort_id, survey_name, start_date, end_date } = req.body;

    const { data: instance, error: instanceError } = await supabase
      .from('tracer_survey_instances')
      .insert([{
        template_id,
        cohort_id,
        survey_name,
        start_date,
        end_date,
        status: 'active',
        created_by: req.user.id
      }])
      .select()
      .single();

    if (instanceError) throw instanceError;

    // Get all cohort members
    const { data: members, error: membersError } = await supabase
      .from('cohort_members')
      .select('alumni_id')
      .eq('cohort_id', cohort_id);

    if (membersError) throw membersError;

    // Create response records
    const responses = members.map(m => ({
      survey_instance_id: instance.id,
      alumni_id: m.alumni_id,
      response_status: 'in-progress',
      started_at: new Date()
    }));

    const { error: responseError } = await supabase
      .from('tracer_survey_responses')
      .insert(responses);

    if (responseError) throw responseError;

    res.status(201).json({
      message: 'Survey instance created successfully',
      instanceId: instance.id
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create instance', details: error.message });
  }
});

// ======================== SURVEY RESPONSES ========================

// Get my response
router.get('/my-response/:surveyInstanceId', verifyToken, async (req, res) => {
  try {
    const { data: response, error } = await supabase
      .from('tracer_survey_responses')
      .select('*')
      .eq('survey_instance_id', req.params.surveyInstanceId)
      .eq('alumni_id', req.user.id)
      .single();

    if (error) return res.status(404).json({ error: 'Response not found' });

    res.json({ response });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch response', details: error.message });
  }
});

// Submit/Update response
router.post('/responses', verifyToken, checkRole('Alumni'), async (req, res) => {
  try {
    const { survey_instance_id, ...responseData } = req.body;

    const { data, error } = await supabase
      .from('tracer_survey_responses')
      .upsert({
        ...responseData,
        survey_instance_id,
        alumni_id: req.user.id,
        updated_at: new Date(),
        completed_at: responseData.response_status === 'submitted' ? new Date() : null
      })
      .select();

    if (error) throw error;

    res.status(201).json({
      message: 'Survey response submitted successfully',
      response: data[0]
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit response', details: error.message });
  }
});

module.exports = router;

