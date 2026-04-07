// Role access rules: define which pages each role can visit
const accessRules = {
  'Administrator': ['adminDashboard.html', 'alumniLib.html', 'contentMn.html', 'accountMn.html', 'settings.html', 'cohortManagement.html', 'surveyManagement.html'],
  'Alumni': ['userHome.html', 'userProfile.html', 'surveyResponse.html'],
  'Program Chair': ['adminDashboard.html', 'alumniLib.html', 'surveyManagement.html'],
  'Career/Placement Office': ['alumniLib.html'],
  'Registrar/QA Office': ['cohortManagement.html', 'adminDashboard.html'],
  'Encoder': ['cohortManagement.html']
};

async function checkAccess() {
  const user = StorageAPI.getCurrentUser();
  const page = window.location.pathname.split("/").pop() || 'landingPage.html';

  // Allow landing page and login page for everyone
  if (page === 'landingPage.html' || page === 'login.html' || page === '') return;

  if (!user || !accessRules[user.role_name]?.includes(page)) {
    console.warn(`Access denied for ${user?.role_name} to ${page}`);
    window.location.href = "login.html";
  }
}

// Run access check
checkAccess();

// Hide sidebar links the user cannot access
window.addEventListener('DOMContentLoaded', () => {
  const user = StorageAPI.getCurrentUser();
  if (!user) return;

  const navLinks = document.querySelectorAll('.sidebar .nav-link, .nav-item .nav-link');
  navLinks.forEach(link => {
    const roles = link.dataset.role?.split(',') || [];
    if (roles.length > 0 && !roles.includes(user.role_name)) {
      link.style.display = 'none';
    }
  });
});

