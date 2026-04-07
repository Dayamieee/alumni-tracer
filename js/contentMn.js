// Purpose: manage announcements, jobs, and surveys with localStorage persistence.
// --- Content Management JavaScript ---

// Keys used to store lists in localStorage
const STORAGE_KEYS = {
  announcements: "alumniAnnouncements",
  jobs: "alumniJobs",
  surveys: "alumniSurveys"
};

// Current logged-in user (if any)
const currentUser = (typeof StorageAPI !== 'undefined') ? StorageAPI.getCurrentUser() : JSON.parse(localStorage.getItem('currentUser') || 'null');

// Load a list from localStorage; fall back to defaults if missing/invalid
function loadList(key, fallback) {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

// Save a list to localStorage
function saveList(key, list) {
  localStorage.setItem(key, JSON.stringify(list));
}

// Sample data storage (in real applications, this would be a backend API)
const defaultAnnouncements = [
  {
    id: 1,
    title: 'Welcome to the New Alumni Portal',
    category: 'General',
    content: 'We are excited to announce the launch of our new alumni portal with enhanced features and better connectivity.',
    imageUrl: '',          // optional image
    carousel: true,        // show in carousel on homepage
    date: new Date('2024-01-15') // announcement date
  },
  {
    id: 2,
    title: 'Annual Alumni Homecoming 2024',
    category: 'Events',
    content: 'Join us for our annual homecoming celebration on March 15, 2024. Register now!',
    imageUrl: '',
    carousel: true,
    date: new Date('2024-01-20')
  }
];

const defaultJobs = [
  {
    id: 1,
    title: 'Senior Software Engineer',
    company: 'Tech Innovations Inc.',
    department: 'Technology',
    location: 'San Francisco, CA',
    description: 'We are seeking an experienced Senior Software Engineer to join our growing team.',
    link: 'https://example.com/job1', // job application link
    date: new Date('2024-01-22')
  },
  {
    id: 2,
    title: 'Marketing Manager',
    company: 'Brand Solutions Co.',
    department: 'Marketing',
    location: 'New York, NY',
    description: 'Looking for a creative Marketing Manager to lead our campaigns.',
    link: 'https://example.com/job2',
    date: new Date('2024-01-23')
  }
];

const defaultSurveys = [
  {
    id: 1,
    title: 'Alumni Career Satisfaction Survey',
    description: 'Help us understand your career journey and how we can better support our alumni.',
    link: 'https://forms.example.com/survey1',
    deadline: new Date('2024-02-28'),
    status: 'Active' // Active or Completed
  },
  {
    id: 2,
    title: 'Program Feedback Survey',
    description: 'Share your thoughts on our academic programs and suggest improvements.',
    link: 'https://forms.example.com/survey2',
    deadline: new Date('2024-03-15'),
    status: 'Active'
  }
];

// Content arrays (will be populated from API when available)
let announcements = [];
let jobs = [];
let surveys = [];

// Load content from API (fall back to localStorage/defaults)
async function loadContent() {
  try {
    const [annResp, jobResp, survResp] = await Promise.allSettled([
      AnnouncementAPI.getAll(),
      JobAPI.getAll(),
      SurveyAPI.getAll()
    ]);

    if (annResp.status === 'fulfilled' && Array.isArray(annResp.value)) announcements = annResp.value;
    else announcements = loadList(STORAGE_KEYS.announcements, defaultAnnouncements);

    if (jobResp.status === 'fulfilled' && Array.isArray(jobResp.value)) jobs = jobResp.value;
    else jobs = loadList(STORAGE_KEYS.jobs, defaultJobs);

    if (survResp.status === 'fulfilled' && Array.isArray(survResp.value)) surveys = survResp.value;
    else surveys = loadList(STORAGE_KEYS.surveys, defaultSurveys);
  } catch (e) {
    announcements = loadList(STORAGE_KEYS.announcements, defaultAnnouncements);
    jobs = loadList(STORAGE_KEYS.jobs, defaultJobs);
    surveys = loadList(STORAGE_KEYS.surveys, defaultSurveys);
  }
}

// --- Helper Functions ---

// Format date in "Jan 15, 2024" format
function formatDate(date) {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

// Check if survey deadline is within 7 days from today
function isDeadlineNear(deadline) {
  const today = new Date();
  const deadlineDate = new Date(deadline);
  const diffTime = deadlineDate - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); // convert ms to days
  return diffDays <= 7 && diffDays >= 0;
}

// --- Render Functions ---

// Render Announcements to the page
function renderAnnouncements() {
  const announcementList = document.getElementById('announcementList');

  // Show empty state if no announcements exist
  if (announcements.length === 0) {
    announcementList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <i class="bi bi-megaphone"></i>
        </div>
        <h3 class="empty-state-title">No Announcements Yet</h3>
        <p class="empty-state-text">Start by adding your first announcement to keep alumni informed.</p>
        <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#addAnnouncementModal">
          <i class="bi bi-plus-circle"></i>
          Add Announcement
        </button>
      </div>
    `;
    return;
  }

  // Generate HTML for each announcement
  announcementList.innerHTML = announcements.map(announcement => `
    <div class="content-item">
      <div class="content-icon-wrapper content-icon-announcement">
        <i class="bi bi-megaphone-fill"></i>
      </div>
      <div class="content-body">
        <div class="content-header-row">
          <div class="content-title-group">
            <h4 class="content-title">${announcement.title}</h4>
            <div class="content-meta">
              <span class="content-meta-item">
                <i class="bi bi-tag"></i>
                ${announcement.category}
              </span>
              <span class="content-meta-item">
                <i class="bi bi-calendar"></i>
                ${formatDate(announcement.date)}
              </span>
              ${announcement.carousel ? '<span class="carousel-badge"><i class="bi bi-images"></i> In Carousel</span>' : ''}
            </div>
          </div>
          <div class="content-actions">
            <button class="btn btn-sm btn-secondary" onclick="editAnnouncement(${announcement.id})">
              <i class="bi bi-pencil"></i> Edit
            </button>
            <button class="btn btn-sm btn-danger" onclick="deleteAnnouncement(${announcement.id})">
              <i class="bi bi-trash"></i> Delete
            </button>
          </div>
        </div>
        <p class="content-description">${announcement.content}</p>
      </div>
    </div>
  `).join('');
}

// Render Jobs to the page
function renderJobs() {
  const jobList = document.getElementById('jobList');

  if (jobs.length === 0) {
    jobList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <i class="bi bi-briefcase"></i>
        </div>
        <h3 class="empty-state-title">No Job Openings Yet</h3>
        <p class="empty-state-text">Post job opportunities to help alumni advance their careers.</p>
        <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#addJobModal">
          <i class="bi bi-plus-circle"></i>
          Post Job Opening
        </button>
      </div>
    `;
    return;
  }

  jobList.innerHTML = jobs.map(job => `
    <div class="content-item">
      <div class="content-icon-wrapper content-icon-job">
        <i class="bi bi-briefcase-fill"></i>
      </div>
      <div class="content-body">
        <div class="content-header-row">
          <div class="content-title-group">
            <h4 class="content-title">${job.title}</h4>
            <div class="company-info">
              <span class="company-name">${job.company}</span>
              <span class="badge badge-success">${job.department}</span>
            </div>
            <div class="location-info">
              <i class="bi bi-geo-alt"></i> ${job.location}
            </div>
            <div class="content-meta">
              <span class="content-meta-item">
                <i class="bi bi-calendar"></i> Posted ${formatDate(job.date)}
              </span>
            </div>
          </div>
          <div class="content-actions">
            <a href="${job.link}" target="_blank" class="btn btn-sm btn-primary">
              <i class="bi bi-box-arrow-up-right"></i> View
            </a>
            <button class="btn btn-sm btn-secondary" onclick="editJob(${job.id})">
              <i class="bi bi-pencil"></i> Edit
            </button>
            <button class="btn btn-sm btn-danger" onclick="deleteJob(${job.id})">
              <i class="bi bi-trash"></i> Delete
            </button>
          </div>
        </div>
        <p class="content-description">${job.description}</p>
      </div>
    </div>
  `).join('');
}

// Render Surveys to the page
function renderSurveys() {
  const surveyList = document.getElementById('surveyList');

  if (surveys.length === 0) {
    surveyList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <i class="bi bi-clipboard-data"></i>
        </div>
        <h3 class="empty-state-title">No Surveys Yet</h3>
        <p class="empty-state-text">Add survey links to gather valuable feedback from alumni.</p>
        <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#addSurveyModal">
          <i class="bi bi-plus-circle"></i>
          Add Survey Link
        </button>
      </div>
    `;
    return;
  }

  surveyList.innerHTML = surveys.map(survey => `
    <div class="content-item">
      <div class="content-icon-wrapper content-icon-survey">
        <i class="bi bi-clipboard-data-fill"></i>
      </div>
      <div class="content-body">
        <div class="content-header-row">
          <div class="content-title-group">
            <h4 class="content-title">${survey.title}</h4>
            <div class="content-meta">
              <span class="badge ${survey.status === 'Active' ? 'badge-success' : 'badge-warning'}">${survey.status}</span>
              <span class="survey-deadline ${isDeadlineNear(survey.deadline) ? 'text-danger' : ''}">
                <i class="bi bi-clock"></i> Deadline: ${formatDate(survey.deadline)}
              </span>
            </div>
          </div>
          <div class="content-actions">
            <a href="${survey.link}" target="_blank" class="btn btn-sm btn-primary">
              <i class="bi bi-box-arrow-up-right"></i> Open
            </a>
            <button class="btn btn-sm btn-secondary" onclick="editSurvey(${survey.id})">
              <i class="bi bi-pencil"></i> Edit
            </button>
            <button class="btn btn-sm btn-danger" onclick="deleteSurvey(${survey.id})">
              <i class="bi bi-trash"></i> Delete
            </button>
          </div>
        </div>
        <p class="content-description">${survey.description}</p>
      </div>
    </div>
  `).join('');
}

// --- Add New Content Functions ---
// Add Announcement
function addAnnouncement() {
  const title = document.getElementById('announcementTitle').value;
  const category = document.getElementById('announcementCategory').value;
  const content = document.getElementById('announcementContent').value;
  const imageUrl = document.getElementById('announcementImage').value;
  const carousel = document.getElementById('announcementCarousel').checked;

  if (!title || !category || !content) {
    alert('Please fill in all required fields');
    return;
  }
  const createdBy = currentUser && currentUser.id ? currentUser.id : null;
  if (!createdBy) {
    alert('You must be logged in to create announcements.');
    return;
  }

  try {
    const resp = await AnnouncementAPI.create(title, content, createdBy);
    // refresh local list (try reload from API)
    await loadContent();
    renderAnnouncements();
    document.getElementById('announcementForm').reset();
    const modal = bootstrap.Modal.getInstance(document.getElementById('addAnnouncementModal'));
    if (modal) modal.hide();
    alert('Announcement added successfully!');
  } catch (e) {
    console.error('Failed to create announcement', e);
    alert('Failed to create announcement');
  }
}

// Delete Announcement
function deleteAnnouncement(id) {
  if (confirm('Are you sure you want to delete this announcement?')) {
    try {
      await AnnouncementAPI.delete(id);
      await loadContent();
      renderAnnouncements();
    } catch (e) {
      console.error('Failed to delete announcement', e);
      // fallback to local removal
      announcements = announcements.filter(a => a.id !== id);
      saveList(STORAGE_KEYS.announcements, announcements);
      renderAnnouncements();
    }
  }
}

// Add Job
function addJob() {
  const title = document.getElementById('jobTitle').value;
  const company = document.getElementById('jobCompany').value;
  const department = document.getElementById('jobDepartment').value;
  const location = document.getElementById('jobLocation').value;
  const description = document.getElementById('jobDescription').value;
  const link = document.getElementById('jobLink').value;

  if (!title || !company || !department || !location || !description || !link) {
    alert('Please fill in all required fields');
    return;
  }
  const postedBy = currentUser && currentUser.id ? currentUser.id : null;
  if (!postedBy) {
    alert('You must be logged in to post a job.');
    return;
  }

  try {
    await JobAPI.create(title, company, description, location, department, postedBy);
    await loadContent();
    renderJobs();
    document.getElementById('jobForm').reset();
    const modal = bootstrap.Modal.getInstance(document.getElementById('addJobModal'));
    if (modal) modal.hide();
    alert('Job opening posted successfully!');
  } catch (e) {
    console.error('Failed to post job', e);
    alert('Failed to post job');
  }
}

// Delete Job
function deleteJob(id) {
  if (confirm('Are you sure you want to delete this job opening?')) {
    try {
      await JobAPI.delete(id);
      await loadContent();
      renderJobs();
    } catch (e) {
      console.error('Failed to delete job', e);
      jobs = jobs.filter(j => j.id !== id);
      saveList(STORAGE_KEYS.jobs, jobs);
      renderJobs();
    }
  }
}

// Add Survey
function addSurvey() {
  const title = document.getElementById('surveyTitle').value;
  const description = document.getElementById('surveyDescription').value;
  const link = document.getElementById('surveyLink').value;
  const deadline = document.getElementById('surveyDeadline').value;

  if (!title || !description || !link || !deadline) {
    alert('Please fill in all required fields');
    return;
  }
  const createdBy = currentUser && currentUser.id ? currentUser.id : null;
  if (!createdBy) {
    alert('You must be logged in to create surveys.');
    return;
  }

  try {
    await SurveyAPI.create(title, description, createdBy, deadline);
    await loadContent();
    renderSurveys();
    document.getElementById('surveyForm').reset();
    const modal = bootstrap.Modal.getInstance(document.getElementById('addSurveyModal'));
    if (modal) modal.hide();
    alert('Survey link added successfully!');
  } catch (e) {
    console.error('Failed to add survey', e);
    alert('Failed to add survey');
  }
}

// Delete Survey
function deleteSurvey(id) {
  if (confirm('Are you sure you want to delete this survey?')) {
    try {
      await SurveyAPI.delete(id);
      await loadContent();
      renderSurveys();
    } catch (e) {
      console.error('Failed to delete survey', e);
      surveys = surveys.filter(s => s.id !== id);
      saveList(STORAGE_KEYS.surveys, surveys);
      renderSurveys();
    }
  }
}

// --- Edit Content Functionality ---
function editContent(type, id) {
  let item;
  let formHtml = '';

  // Announcement edit form
  if (type === 'announcement') {
    item = announcements.find(a => a.id === id);
    document.getElementById('editModalTitle').innerText = 'Edit Announcement';
    formHtml = `
      <!-- Form fields pre-filled with announcement data -->
    `;
  } else if (type === 'job') {
    item = jobs.find(j => j.id === id);
    document.getElementById('editModalTitle').innerText = 'Edit Job Opening';
    formHtml = `
      <!-- Form fields pre-filled with job data -->
    `;
  } else if (type === 'survey') {
    item = surveys.find(s => s.id === id);
    document.getElementById('editModalTitle').innerText = 'Edit Survey';
    formHtml = `
      <!-- Form fields pre-filled with survey data -->
    `;
  }

  document.getElementById('editFormFields').innerHTML = formHtml;
  const modal = new bootstrap.Modal(document.getElementById('editContentModal'));
  modal.show();

  document.getElementById('saveEditBtn').onclick = function() {
    // Update the item based on type
    if (type === 'announcement') {
      item.title = document.getElementById('editTitle').value;
      item.category = document.getElementById('editCategory').value;
      item.content = document.getElementById('editContent').value;
      item.imageUrl = document.getElementById('editImage').value;
      item.carousel = document.getElementById('editCarousel').checked;
      // Persist change via API if available
      (async () => {
        try {
          if (typeof AnnouncementAPI !== 'undefined') {
            await AnnouncementAPI.update(item.id, item.title, item.content);
            await loadContent();
            renderAnnouncements();
            return;
          }
        } catch (e) {
          console.error('Failed to update announcement via API', e);
        }
        saveList(STORAGE_KEYS.announcements, announcements);
        renderAnnouncements();
      })();
    } else if (type === 'job') {
      item.title = document.getElementById('editTitle').value;
      item.company = document.getElementById('editCompany').value;
      item.department = document.getElementById('editDepartment').value;
      item.location = document.getElementById('editLocation').value;
      item.description = document.getElementById('editContent').value;
      item.link = document.getElementById('editLink').value;
      (async () => {
        try {
          if (typeof JobAPI !== 'undefined') {
            await JobAPI.update(item.id, item.title, item.company, item.description, item.location, item.department);
            await loadContent();
            renderJobs();
            return;
          }
        } catch (e) {
          console.error('Failed to update job via API', e);
        }
        saveList(STORAGE_KEYS.jobs, jobs);
        renderJobs();
      })();
    } else if (type === 'survey') {
      item.title = document.getElementById('editTitle').value;
      item.description = document.getElementById('editContent').value;
      item.link = document.getElementById('editLink').value;
      item.deadline = new Date(document.getElementById('editDeadline').value);
      (async () => {
        try {
          if (typeof SurveyAPI !== 'undefined') {
            await SurveyAPI.create(item.title, item.description, currentUser && currentUser.id, item.deadline);
            await loadContent();
            renderSurveys();
            return;
          }
        } catch (e) {
          console.error('Failed to update survey via API', e);
        }
        saveList(STORAGE_KEYS.surveys, surveys);
        renderSurveys();
      })();
    }
    modal.hide();
    alert('Content updated successfully!');
  };
}

// Wrapper functions for edit buttons
function editAnnouncement(id) { editContent('announcement', id); }
function editJob(id) { editContent('job', id); }
function editSurvey(id) { editContent('survey', id); }

// Initialize content on page load
document.addEventListener('DOMContentLoaded', function() {
  (async function() {
    await loadContent();
    renderAnnouncements();
    renderJobs();
    renderSurveys();
  })();
});
