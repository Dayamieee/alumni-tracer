// --- Dashboard Data ---
// Object holding counts for different sections on the dashboard
const dashboardData = {
  courses: { 'Computer Science': 45, 'Business Admin': 38, 'Engineering': 32, 'Education': 25, 'Medicine': 18 },
  announcements: { 'Events': 15, 'Academic': 12, 'Alumni News': 10, 'Achievements': 8, 'General': 6 },
  jobs: { 'Technology': 22, 'Finance': 15, 'Healthcare': 12, 'Education': 10, 'Marketing': 8 },
  surveys: { 'Active': 8, 'Completed': 15, 'Pending': 5 }
};

// --- Animate Counters ---
// Set default font and color for all Chart.js charts
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.color = '#64748b';

// Define color palettes for different chart types
const colorPalettes = {
  blue: ['#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe', '#dbeafe'],
  green: ['#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#d1fae5'],
  purple: ['#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe', '#ede9fe'],
  orange: ['#f59e0b', '#fbbf24', '#fcd34d', '#fde68a', '#fef3c7']
};

// Function to animate number counters (like counting up)
function animateValue(element, start, end, duration) {
  let startTimestamp = null;
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp; // save starting time
    const progress = Math.min((timestamp - startTimestamp) / duration, 1); // progress 0→1
    element.textContent = Math.floor(progress * (end - start) + start); // calculate current value
    if (progress < 1) window.requestAnimationFrame(step); // keep animating
  };
  window.requestAnimationFrame(step); // start animation
}

// Calculate totals for each category
const totalCourses = Object.values(dashboardData.courses).reduce((a, b) => a + b, 0);
const totalAnnouncements = Object.values(dashboardData.announcements).reduce((a, b) => a + b, 0);
const totalJobs = Object.values(dashboardData.jobs).reduce((a, b) => a + b, 0);
const totalSurveys = Object.values(dashboardData.surveys).reduce((a, b) => a + b, 0);

// Animate counters when the page loads
window.addEventListener('DOMContentLoaded', () => {
  animateValue(document.getElementById('totalCourses'), 0, totalCourses, 1500);
  animateValue(document.getElementById('totalAnnouncements'), 0, totalAnnouncements, 1500);
  animateValue(document.getElementById('totalJobs'), 0, totalJobs, 1500);
  animateValue(document.getElementById('totalSurveys'), 0, totalSurveys, 1500);
  // Load live counts from API if available
  (async function fetchCounts() {
    try {
      if (typeof AnnouncementAPI !== 'undefined' && typeof JobAPI !== 'undefined' && typeof SurveyAPI !== 'undefined') {
        const [anns, jobs, svs] = await Promise.all([
          AnnouncementAPI.getAll(),
          JobAPI.getAll(),
          SurveyAPI.getAll()
        ]);
        if (Array.isArray(anns)) document.getElementById('totalAnnouncements').textContent = anns.length;
        if (Array.isArray(jobs)) document.getElementById('totalJobs').textContent = jobs.length;
        if (Array.isArray(svs)) document.getElementById('totalSurveys').textContent = svs.length;
      }
    } catch (e) {
      console.error('Failed to fetch counts from API', e);
    }
  })();
});

// --- Charts ---
// Function to create a pie chart
function createChart(ctx, labels, data, colors) {
  return new Chart(ctx, {
    type: 'pie', // pie chart
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors, // slice colors
        borderColor: '#fff', // border between slices
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { padding: 15, font: { size: 12 } } },
        tooltip: { // customize tooltip
          backgroundColor: '#0f172a',
          padding: 12,
          cornerRadius: 8,
          titleFont: { size: 14, weight: 'bold' },
          bodyFont: { size: 13 },
          callbacks: {
            // Show value + percentage in tooltip
            label: function (context) {
              const label = context.label || '';
              const value = context.parsed || 0;
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const perc = ((value / total) * 100).toFixed(1);
              return `${label}: ${value} (${perc}%)`;
            }
          }
        }
      }
    }
  });
}

// Create charts for each category
createChart(
  document.getElementById('coursesChart').getContext('2d'),
  Object.keys(dashboardData.courses),
  Object.values(dashboardData.courses),
  colorPalettes.blue
);

createChart(
  document.getElementById('announcementsChart').getContext('2d'),
  Object.keys(dashboardData.announcements),
  Object.values(dashboardData.announcements),
  colorPalettes.green
);

createChart(
  document.getElementById('jobsChart').getContext('2d'),
  Object.keys(dashboardData.jobs),
  Object.values(dashboardData.jobs),
  colorPalettes.purple
);

createChart(
  document.getElementById('surveysChart').getContext('2d'),
  Object.keys(dashboardData.surveys),
  Object.values(dashboardData.surveys),
  colorPalettes.orange
);

// --- Recent Activity Pagination ---
// Array of recent activities on the dashboard
const activities = [
  { title: 'New announcement posted', time: '2 minutes ago', icon: 'bi-plus-circle', color: 'success' },
  { title: 'New job opening added', time: '15 minutes ago', icon: 'bi-briefcase', color: 'info' },
  { title: 'Survey completed by 45 alumni', time: '1 hour ago', icon: 'bi-clipboard-check', color: 'warning' },
  { title: 'New alumni registered', time: '3 hours ago', icon: 'bi-person-plus', color: 'purple' },
  { title: 'Event created: Alumni Meetup', time: '5 hours ago', icon: 'bi-calendar-event', color: 'blue' },
  { title: 'Achievement posted', time: '1 day ago', icon: 'bi-trophy', color: 'orange' },
  { title: 'Course updated', time: '2 days ago', icon: 'bi-journal-bookmark', color: 'green' },
  { title: 'Survey sent', time: '3 days ago', icon: 'bi-clipboard-data', color: 'purple' }
];

let currentPage = 1; // start on page 1
const itemsPerPage = 4; // 4 activities per page

// Function to render activities for the current page
function renderActivities() {
  const start = (currentPage - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  const activityList = document.getElementById('activityList');
  activityList.innerHTML = ''; // clear previous items
  const pageItems = activities.slice(start, end); // get items for current page

  // create HTML for each activity
  pageItems.forEach(act => {
    const item = document.createElement('div');
    item.className = 'activity-item d-flex align-items-start mb-2';
    item.innerHTML = `
      <div class="activity-icon activity-icon-${act.color} me-2">
        <i class="bi ${act.icon}"></i>
      </div>
      <div class="activity-content">
        <div class="activity-title">${act.title}</div>
        <div class="activity-time">${act.time}</div>
      </div>
    `;
    activityList.appendChild(item); // add to the activity list container
  });

  // Enable/disable prev & next buttons
  document.getElementById('prevPage').disabled = currentPage === 1;
  document.getElementById('nextPage').disabled = end >= activities.length;
}

// Pagination button events
document.getElementById('prevPage').addEventListener('click', () => {
  if (currentPage > 1) { currentPage--; renderActivities(); }
});

document.getElementById('nextPage').addEventListener('click', () => {
  if ((currentPage * itemsPerPage) < activities.length) { currentPage++; renderActivities(); }
});

// Initial render of activities
renderActivities();
