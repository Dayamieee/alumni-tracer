const express = require('express');
const cors = require('cors');
require('dotenv').config();
const path = require('path');

const app = express();
const PORT = process.env.SERVER_PORT || 5000;

// Import middleware
const { auditLog } = require('./middleware/auth');

// Import routes
const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profiles');
const announcementRoutes = require('./routes/announcements');
const jobRoutes = require('./routes/jobs');
const surveyRoutes = require('./routes/surveys');
const rolePermissionsRoutes = require('./routes/rolePermissions');
const auditLogRoutes = require('./routes/auditLog');
const cohortRegistryRoutes = require('./routes/cohortRegistry');
const tracerSurveyRoutes = require('./routes/tracerSurvey');
const alumniProfilesRoutes = require('./routes/alumniProfiles');

// Middleware
app.use(express.json());
app.use(cors());
app.use(auditLog);

// Serve frontend static files from project root
app.use(express.static(path.join(__dirname, '..')));

// Serve landing page at root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'landingPage.html'));
});

// Test route
app.get('/api/test', (req, res) => {
  res.json({ message: 'Backend is working!' });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/alumni-profiles', alumniProfilesRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/surveys', surveyRoutes);
app.use('/api/role-permissions', rolePermissionsRoutes);
app.use('/api/audit-logs', auditLogRoutes);
app.use('/api/cohort-registry', cohortRegistryRoutes);
app.use('/api/tracer-survey', tracerSurveyRoutes);

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
