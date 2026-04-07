// Purpose: manage settings page data and interactions.
// ======================= Settings JavaScript =======================

// Mock superadmin data
// In a real application, this data would come from a database
let superAdminData = {
  email: 'superadmin@loa.edu', // Superadmin email
  password: 'super123', // Superadmin password (hashed in real app)
  lastLogin: new Date(), // Current login timestamp
  passwordChanged: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) // 60 days ago
};

// ======================= Toggle Password Visibility =======================
// Toggle between showing and hiding the password
function togglePassword(fieldId) {
  const field = document.getElementById(fieldId); // Get the input field by ID
  const button = field.nextElementSibling; // Get the toggle button next to input
  const icon = button.querySelector('i'); // Get the icon inside the button
  
  if (field.type === 'password') { // If field is currently password
    field.type = 'text'; // Show text
    icon.classList.remove('bi-eye'); // Change icon to "eye-slash"
    icon.classList.add('bi-eye-slash');
  } else { // If field is text
    field.type = 'password'; // Hide password
    icon.classList.remove('bi-eye-slash'); // Change icon to "eye"
    icon.classList.add('bi-eye');
  }
}

// ======================= Reset Password Form =======================
// Clears all input fields and resets toggle icons
function resetPasswordForm() {
  document.getElementById('changePasswordForm').reset(); // Reset all fields

  // Reset all toggle icons to eye
  document.querySelectorAll('.password-toggle i').forEach(icon => {
    icon.classList.remove('bi-eye-slash');
    icon.classList.add('bi-eye');
  });

  // Reset all input fields to type password
  document.querySelectorAll('.password-input-wrapper input').forEach(input => {
    input.type = 'password';
  });
}

// ======================= Validate Password Strength =======================
// Checks if password meets criteria (length, uppercase, lowercase, number)
function validatePasswordStrength(password) {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password); // Regex for uppercase
  const hasLowerCase = /[a-z]/.test(password); // Regex for lowercase
  const hasNumbers = /\d/.test(password); // Regex for digits

  // Validate length
  if (password.length < minLength) {
    return { valid: false, message: 'Password must be at least 8 characters long' };
  }
  // Validate uppercase
  if (!hasUpperCase) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' };
  }
  // Validate lowercase
  if (!hasLowerCase) {
    return { valid: false, message: 'Password must contain at least one lowercase letter' };
  }
  // Validate number
  if (!hasNumbers) {
    return { valid: false, message: 'Password must contain at least one number' };
  }

  // If all checks pass
  return { valid: true, message: 'Password is strong' };
}

// ======================= Show Alert Message =======================
// Display a temporary alert message on the page
function showAlert(message, type = 'danger') {
  const alertDiv = document.createElement('div'); // Create div element
  alertDiv.className = `alert alert-${type} alert-dismissible fade show`; // Bootstrap alert classes
  alertDiv.innerHTML = `
    <i class="bi ${type === 'danger' ? 'bi-exclamation-triangle' : 'bi-check-circle'}"></i>
    <div>${message}</div>
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  `;

  const form = document.getElementById('changePasswordForm'); // Get the form element
  form.parentNode.insertBefore(alertDiv, form); // Insert alert above the form

  // Remove alert after 5 seconds
  setTimeout(() => {
    alertDiv.remove();
  }, 5000);
}

// ======================= Handle Password Change =======================
function handlePasswordChange(event) {
  event.preventDefault(); // Prevent form submission

  const currentPassword = document.getElementById('currentPassword').value;
  const newPassword = document.getElementById('newPassword').value;
  const confirmPassword = document.getElementById('confirmPassword').value;

  // Remove any existing alerts
  document.querySelectorAll('.alert-dismissible').forEach(alert => alert.remove());

  // Validate current password
  if (currentPassword !== superAdminData.password) {
    showAlert('Current password is incorrect. Please try again.', 'danger');
    return;
  }

  // Validate new password strength
  const passwordValidation = validatePasswordStrength(newPassword);
  if (!passwordValidation.valid) {
    showAlert(passwordValidation.message, 'danger');
    return;
  }

  // Check if new password matches confirm password
  if (newPassword !== confirmPassword) {
    showAlert('New password and confirm password do not match.', 'danger');
    return;
  }

  // Check if new password is different from current password
  if (newPassword === currentPassword) {
    showAlert('New password must be different from your current password.', 'danger');
    return;
  }

  // All validations passed - update password
  superAdminData.password = newPassword; // Update mock password
  superAdminData.passwordChanged = new Date(); // Update password changed timestamp

  // Real application would send this to server with fetch/AJAX
  console.log('Password updated successfully');
  console.log('New password (encrypted in real app):', newPassword);

  // Show success modal
  const successModal = new bootstrap.Modal(document.getElementById('successModal'));
  successModal.show();

  // Reset form
  resetPasswordForm();

  // Redirect to login page after 3 seconds (here just console log)
  setTimeout(() => {
    console.log('Would redirect to login page');
    successModal.hide();
    showAlert('Password updated successfully! In production, you would be logged out now.', 'success');
    updatePasswordChangedDisplay();
  }, 3000);
}

// ======================= Format Date for Display =======================
// Converts Date object to relative time string (e.g., Today, 2 days ago)
function formatRelativeTime(date) {
  const now = new Date();
  const diffInMs = now - date; // Difference in milliseconds
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24)); // Convert to days

  if (diffInDays === 0) return 'Today';
  if (diffInDays === 1) return 'Yesterday';
  if (diffInDays < 7) return `${diffInDays} days ago`;
  if (diffInDays < 30) {
    const weeks = Math.floor(diffInDays / 7);
    return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
  }
  if (diffInDays < 365) {
    const months = Math.floor(diffInDays / 30);
    return `${months} month${months > 1 ? 's' : ''} ago`;
  }
  const years = Math.floor(diffInDays / 365);
  return `${years} year${years > 1 ? 's' : ''} ago`;
}

// ======================= Update Display Functions =======================
function updatePasswordChangedDisplay() {
  const passwordChangedElement = document.getElementById('passwordChanged');
  if (passwordChangedElement) {
    passwordChangedElement.textContent = formatRelativeTime(superAdminData.passwordChanged);
  }
}

function updateLastLoginDisplay() {
  const lastLoginElement = document.getElementById('lastLogin');
  if (lastLoginElement) {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    lastLoginElement.textContent = `Today at ${displayHours}:${minutes} ${ampm}`;
  }
}

// ======================= Initialize on Page Load =======================
document.addEventListener('DOMContentLoaded', function() {
  // Attach form submit event
  const form = document.getElementById('changePasswordForm');
  if (form) form.addEventListener('submit', handlePasswordChange);

  // Update displays
  updateLastLoginDisplay();
  updatePasswordChangedDisplay();

  // Real-time password strength validation
  const newPasswordField = document.getElementById('newPassword');
  if (newPasswordField) {
    newPasswordField.addEventListener('input', function() {
      const password = this.value;
      if (password.length > 0) {
        const validation = validatePasswordStrength(password);
        const requirementsText = this.parentElement.nextElementSibling;
        if (requirementsText && requirementsText.classList.contains('password-requirements')) {
          const small = requirementsText.querySelector('small');
          if (validation.valid) {
            small.innerHTML = '<i class="bi bi-check-circle-fill" style="color: #10b981;"></i> Password is strong';
            small.style.color = '#10b981';
          } else {
            small.innerHTML = `<i class="bi bi-info-circle"></i> ${validation.message}`;
            small.style.color = 'var(--text-secondary)';
          }
        }
      }
    });
  }

  // Confirm password match validation
  const confirmPasswordField = document.getElementById('confirmPassword');
  const newPasswordFieldForMatch = document.getElementById('newPassword');

  if (confirmPasswordField && newPasswordFieldForMatch) {
    confirmPasswordField.addEventListener('input', function() {
      const confirmPassword = this.value;
      const newPassword = newPasswordFieldForMatch.value;

      if (confirmPassword.length > 0) {
        // Change border color based on match
        this.style.borderColor = confirmPassword === newPassword ? '#10b981' : '#ef4444';
      } else {
        this.style.borderColor = 'var(--border)'; // Default border
      }
    });
  }
});
