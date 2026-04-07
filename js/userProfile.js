// Purpose: handle user profile interactions, edits, and UI feedback.
// Initialize Bootstrap Modal
const editProfileModal = new bootstrap.Modal(document.getElementById('editProfileModal'));

// Header buttons
const backBtn = document.getElementById('backBtn');
const logoutBtn = document.getElementById('logoutBtn');

if (backBtn) {
  backBtn.addEventListener('click', function(event) {
    event.preventDefault();
    window.location.href = 'userHome.html';
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener('click', function(event) {
    event.preventDefault();
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
  });
}

// Current user (use StorageAPI if available)
const currentUser = (typeof StorageAPI !== 'undefined') ? StorageAPI.getCurrentUser() : JSON.parse(localStorage.getItem('currentUser') || 'null');

// Open edit modal when edit button is clicked
document.querySelector('.edit-profile-btn').addEventListener('click', function() {
  editProfileModal.show();
});

// Save profile changes
document.getElementById('saveProfileBtn').addEventListener('click', async function() {
  // Get values from form
  const studentId = document.getElementById('editStudentId').value;
  const contactNumber = document.getElementById('editContactNumber').value;
  const email = document.getElementById('editEmail').value;
  const course = document.getElementById('editCourse').value;
  const batch = document.getElementById('editBatch').value;
  const aboutMe = document.getElementById('editAboutMe').value;

  // Update displayed information
  document.getElementById('studentId').textContent = studentId;
  document.getElementById('contactNumber').textContent = contactNumber;
  document.getElementById('email').textContent = email;
  document.getElementById('course').textContent = course;
  document.getElementById('batch').textContent = batch;
  document.getElementById('aboutMe').textContent = aboutMe;

  // Update header badge information
  document.querySelector('.badge.bg-warning').innerHTML = `<i class="bi bi-mortarboard"></i> Alumni Batch ${batch}`;
  document.querySelector('.badge.bg-info').innerHTML = `<i class="bi bi-book"></i> ${course}`;

  // Persist to backend if possible
  const profileData = {
    batch_year: batch,
    course,
    phone: contactNumber,
    bio: aboutMe,
    photo_url: null
  };

  try {
    if (currentUser && currentUser.id && typeof ProfileAPI !== 'undefined') {
      await ProfileAPI.updateProfile(currentUser.id, profileData);
    }
  } catch (e) {
    console.error('Failed to save profile to API', e);
  }

  // Show success message and close modal
  showSuccessMessage();
  editProfileModal.hide();
});

// Show success message
function showSuccessMessage() {
  // Create toast element
  const toastHTML = `
    <div class="toast-container position-fixed top-0 end-0 p-3">
      <div id="successToast" class="toast align-items-center text-white bg-success border-0" role="alert" aria-live="assertive" aria-atomic="true">
        <div class="d-flex">
          <div class="toast-body">
            <i class="bi bi-check-circle-fill me-2"></i>
            Profile updated successfully!
          </div>
          <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
      </div>
    </div>
  `;

  // Add toast to body
  document.body.insertAdjacentHTML('beforeend', toastHTML);

  // Show toast
  const toastElement = document.getElementById('successToast');
  const toast = new bootstrap.Toast(toastElement);
  toast.show();

  // Remove toast after it's hidden
  toastElement.addEventListener('hidden.bs.toast', function() {
    toastElement.parentElement.remove();
  });
}

// Handle profile picture upload
document.querySelector('.upload-photo-btn').addEventListener('click', function() {
  // Create file input
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  
  fileInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function(event) {
        // Update profile image
        document.querySelector('.profile-image-large').src = event.target.result;
        
        // Show success message
        const toastHTML = `
          <div class="toast-container position-fixed top-0 end-0 p-3">
            <div id="photoToast" class="toast align-items-center text-white bg-info border-0" role="alert" aria-live="assertive" aria-atomic="true">
              <div class="d-flex">
                <div class="toast-body">
                  <i class="bi bi-camera-fill me-2"></i>
                  Profile photo updated!
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
              </div>
            </div>
          </div>
        `;
        document.body.insertAdjacentHTML('beforeend', toastHTML);
        const toastElement = document.getElementById('photoToast');
        const toast = new bootstrap.Toast(toastElement);
        toast.show();
        toastElement.addEventListener('hidden.bs.toast', function() {
          toastElement.parentElement.remove();
        });
      };
      reader.readAsDataURL(file);
    }
  });
  
  // Trigger file input
  fileInput.click();
});

// Populate form with current values when modal opens
document.getElementById('editProfileModal').addEventListener('show.bs.modal', function() {
  document.getElementById('editStudentId').value = document.getElementById('studentId').textContent;
  document.getElementById('editContactNumber').value = document.getElementById('contactNumber').textContent;
  document.getElementById('editEmail').value = document.getElementById('email').textContent;
  document.getElementById('editCourse').value = document.getElementById('course').textContent;
  document.getElementById('editBatch').value = document.getElementById('batch').textContent;
  document.getElementById('editAboutMe').value = document.getElementById('aboutMe').textContent;
});

// Load profile from API on page load
(async function loadProfile() {
  if (!currentUser) return;
  try {
    if (typeof ProfileAPI !== 'undefined') {
      const profile = await ProfileAPI.getProfile(currentUser.id);
      if (profile) {
        if (profile.batch_year) document.getElementById('batch').textContent = profile.batch_year;
        if (profile.course) document.getElementById('course').textContent = profile.course;
        if (profile.phone) document.getElementById('contactNumber').textContent = profile.phone;
        if (profile.bio) document.getElementById('aboutMe').textContent = profile.bio;
        if (profile.photo_url) document.querySelector('.profile-image-large').src = profile.photo_url;
      }
    }
  } catch (e) {
    console.error('Unable to load profile from API', e);
  }
})();

// Add smooth scroll behavior
document.querySelectorAll('a[href^=\"#\"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  });
});
