// Purpose: manage account records for admin/superadmin views.
// ========================= Account Management JavaScript =========================

// Sample data storage for alumni and faculty accounts
// These arrays simulate what would normally come from a server or database
let alumniAccounts = [
  { id: 1, firstName: 'John', lastName: 'Smith', email: 'john.smith@email.com', phone: '555-0101', course: 'Computer Science', batch: 2023, studentId: 'CS-2023-001' },
  { id: 2, firstName: 'Maria', lastName: 'Garcia', email: 'maria.garcia@email.com', phone: '555-0102', course: 'Business Admin', batch: 2022, studentId: 'BA-2022-045' },
  { id: 3, firstName: 'David', lastName: 'Chen', email: 'david.chen@email.com', phone: '555-0103', course: 'Engineering', batch: 2023, studentId: 'EN-2023-012' },
  { id: 4, firstName: 'Sarah', lastName: 'Johnson', email: 'sarah.johnson@email.com', phone: '555-0104', course: 'Education', batch: 2021, studentId: 'ED-2021-089' },
  // duplicates for testing pagination/filtering
  { id: 5, firstName: 'John', lastName: 'Smith', email: 'john.smith@email.com', phone: '555-0101', course: 'Computer Science', batch: 2023, studentId: 'CS-2023-001' },
  { id: 6, firstName: 'Maria', lastName: 'Garcia', email: 'maria.garcia@email.com', phone: '555-0102', course: 'Business Admin', batch: 2022, studentId: 'BA-2022-045' },
  { id: 7, firstName: 'David', lastName: 'Chen', email: 'david.chen@email.com', phone: '555-0103', course: 'Engineering', batch: 2023, studentId: 'EN-2023-012' },
  { id: 8, firstName: 'Sarah', lastName: 'Johnson', email: 'sarah.johnson@email.com', phone: '555-0104', course: 'Education', batch: 2021, studentId: 'ED-2021-089' }
];

// Faculty accounts sample data
let facultyAccounts = [
  { id: 1, firstName: 'Robert', lastName: 'Williams', email: 'r.williams@university.edu', phone: '555-1001', department: 'Computer Science', role: 'Admin Staff', username: 'rwilliams' },
  { id: 2, firstName: 'Lisa', lastName: 'Brown', email: 'l.brown@university.edu', phone: '555-1002', department: 'Business', role: 'Faculty', username: 'lbrown' },
  { id: 3, firstName: 'James', lastName: 'Davis', email: 'j.davis@university.edu', phone: '555-1003', department: 'Engineering', role: 'Faculty', username: 'jdavis' }
];

// Filtered copies of data for search functionality
let filteredAlumni = [...alumniAccounts]; // Initially all alumni
let filteredFaculty = [...facultyAccounts]; // Initially all faculty

// Pagination variables for controlling which page is shown
let alumniCurrentPage = 1;
let alumniItemsPerPage = 10; // Number of alumni rows per page
let facultyCurrentPage = 1;
let facultyItemsPerPage = 10; // Number of faculty rows per page

// Variables to store which item is selected for deletion
let deleteTarget = null; // ID of account to delete
let deleteType = null;   // Type of account ('alumni' or 'faculty')

// ========================= Render Functions =========================

// Render the alumni accounts table
function renderAlumniAccounts() {
  const tbody = document.getElementById('alumniAccountsBody'); // table body element
  const count = document.getElementById('alumniCount'); // shows total alumni

  // Show the total number of filtered accounts
  count.textContent = `${filteredAlumni.length} account${filteredAlumni.length !== 1 ? 's' : ''}`;

  // Handle empty state (no accounts found)
  if (filteredAlumni.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7">
          <div class="empty-state">
            <div class="empty-state-icon">
              <i class="bi bi-people"></i>
            </div>
            <h3 class="empty-state-title">No Alumni Accounts Found</h3>
            <p class="empty-state-text">Start by adding alumni accounts to the system</p>
            <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#addAlumniModal">
              <i class="bi bi-plus-circle"></i>
              Add Alumni
            </button>
          </div>
        </td>
      </tr>
    `;
    document.getElementById('alumniPagination').style.display = 'none';
    return;
  }

  // Pagination logic
  const totalPages = Math.ceil(filteredAlumni.length / alumniItemsPerPage); // total pages
  const startIndex = (alumniCurrentPage - 1) * alumniItemsPerPage; // start index
  const endIndex = startIndex + alumniItemsPerPage; // end index
  const paginatedAlumni = filteredAlumni.slice(startIndex, endIndex); // slice data for current page

  // Render table rows dynamically
  tbody.innerHTML = paginatedAlumni.map(alumni => `
    <tr>
      <td>
        <div class="account-name">${alumni.firstName} ${alumni.lastName}</div>
        <div class="account-email">${alumni.email}</div>
      </td>
      <td>${alumni.email}</td>
      <td>${alumni.phone}</td>
      <td>${alumni.course}</td>
      <td>${alumni.batch}</td>
      <td>${alumni.studentId}</td>
      <td>
        <div class="action-buttons">
          <button class="btn btn-sm btn-secondary" onclick="editAlumni(${alumni.id})">
            <i class="bi bi-pencil"></i> Edit
          </button>
          <button class="btn btn-sm btn-danger" onclick="confirmDeleteAlumni(${alumni.id})">
            <i class="bi bi-trash"></i> Delete
          </button>
        </div>
      </td>
    </tr>
  `).join('');

  // Render pagination buttons for alumni
  renderAlumniPagination(totalPages);
}

// Render the faculty accounts table (similar to alumni)
function renderFacultyAccounts() {
  const tbody = document.getElementById('facultyAccountsBody');
  const count = document.getElementById('facultyCount');

  count.textContent = `${filteredFaculty.length} account${filteredFaculty.length !== 1 ? 's' : ''}`;

  if (filteredFaculty.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5">
          <div class="empty-state">
            <div class="empty-state-icon">
              <i class="bi bi-person-badge"></i>
            </div>
            <h3 class="empty-state-title">No Faculty Admins Found</h3>
            <p class="empty-state-text">Add faculty administrators to manage the system</p>
            <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#addFacultyModal">
              <i class="bi bi-plus-circle"></i>
              Add Faculty Admin
            </button>
          </div>
        </td>
      </tr>
    `;
    document.getElementById('facultyPagination').style.display = 'none';
    return;
  }

  const totalPages = Math.ceil(filteredFaculty.length / facultyItemsPerPage);
  const startIndex = (facultyCurrentPage - 1) * facultyItemsPerPage;
  const endIndex = startIndex + facultyItemsPerPage;
  const paginatedFaculty = filteredFaculty.slice(startIndex, endIndex);

  tbody.innerHTML = paginatedFaculty.map(faculty => {
    const roleClass = faculty.role.toLowerCase().replace(' ', '-'); // class for styling roles
    return `
      <tr>
        <td>
          <div class="account-name">${faculty.firstName} ${faculty.lastName}</div>
          <div class="account-email">${faculty.email}</div>
        </td>
        <td>${faculty.email}</td>
        <td>${faculty.department}</td>
        <td>
          <span class="role-badge role-${roleClass}">
            ${faculty.role}
          </span>
        </td>
        <td>
          <div class="action-buttons">
            <button class="btn btn-sm btn-secondary" onclick="editFaculty(${faculty.id})">
              <i class="bi bi-pencil"></i> Edit
            </button>
            <button class="btn btn-sm btn-danger" onclick="confirmDeleteFaculty(${faculty.id})">
              <i class="bi bi-trash"></i> Delete
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  renderFacultyPagination(totalPages);
}

// ========================= Filtering Functions =========================

// Filter alumni by search term
function filterAlumni() {
  const searchTerm = document.getElementById('alumniSearch').value.toLowerCase();
  filteredAlumni = alumniAccounts.filter(alumni => 
    `${alumni.firstName} ${alumni.lastName}`.toLowerCase().includes(searchTerm) ||
    alumni.email.toLowerCase().includes(searchTerm) ||
    alumni.course.toLowerCase().includes(searchTerm) ||
    alumni.studentId.toLowerCase().includes(searchTerm) ||
    alumni.phone.includes(searchTerm)
  );
  alumniCurrentPage = 1; // reset to first page
  renderAlumniAccounts();
}

// Filter faculty by search term
function filterFaculty() {
  const searchTerm = document.getElementById('facultySearch').value.toLowerCase();
  filteredFaculty = facultyAccounts.filter(faculty => 
    `${faculty.firstName} ${faculty.lastName}`.toLowerCase().includes(searchTerm) ||
    faculty.email.toLowerCase().includes(searchTerm) ||
    faculty.department.toLowerCase().includes(searchTerm) ||
    faculty.username.toLowerCase().includes(searchTerm)
  );
  facultyCurrentPage = 1;
  renderFacultyAccounts();
}

// ========================= Add/Edit/Delete Functions =========================

// Add new alumni
function addAlumni() {
  const firstName = document.getElementById('alumniFirstName').value;
  const lastName = document.getElementById('alumniLastName').value;
  const email = document.getElementById('alumniEmail').value;
  const phone = document.getElementById('alumniPhone').value;
  const course = document.getElementById('alumniCourse').value;
  const batch = parseInt(document.getElementById('alumniBatch').value);
  const studentId = document.getElementById('alumniStudentId').value;

  if (!firstName || !lastName || !email || !phone || !course || !batch || !studentId) {
    alert('Please fill in all required fields');
    return;
  }

  const newAlumni = {
    id: alumniAccounts.length + 1,
    firstName,
    lastName,
    email,
    phone,
    course,
    batch,
    studentId
  };

  alumniAccounts.push(newAlumni);
  filteredAlumni = [...alumniAccounts];
  renderAlumniAccounts();

  // Reset form and close modal
  document.getElementById('alumniForm').reset();
  const modal = bootstrap.Modal.getInstance(document.getElementById('addAlumniModal'));
  modal.hide();

  alert('Alumni account added successfully!');
}

// Edit alumni (populate edit modal)
function editAlumni(id) {
  const alumni = alumniAccounts.find(a => a.id === id);
  if (!alumni) return;

  document.getElementById('editAlumniId').value = alumni.id;
  document.getElementById('editAlumniFirstName').value = alumni.firstName;
  document.getElementById('editAlumniLastName').value = alumni.lastName;
  document.getElementById('editAlumniEmail').value = alumni.email;
  document.getElementById('editAlumniPhone').value = alumni.phone;
  document.getElementById('editAlumniCourse').value = alumni.course;
  document.getElementById('editAlumniBatch').value = alumni.batch;
  document.getElementById('editAlumniStudentId').value = alumni.studentId;

  const modal = new bootstrap.Modal(document.getElementById('editAlumniModal'));
  modal.show();
}

// Update alumni after editing
function updateAlumni() {
  const id = parseInt(document.getElementById('editAlumniId').value);
  const firstName = document.getElementById('editAlumniFirstName').value;
  const lastName = document.getElementById('editAlumniLastName').value;
  const email = document.getElementById('editAlumniEmail').value;
  const phone = document.getElementById('editAlumniPhone').value;
  const course = document.getElementById('editAlumniCourse').value;
  const batch = parseInt(document.getElementById('editAlumniBatch').value);
  const studentId = document.getElementById('editAlumniStudentId').value;

  if (!firstName || !lastName || !email || !phone || !course || !batch || !studentId) {
    alert('Please fill in all required fields');
    return;
  }

  const index = alumniAccounts.findIndex(a => a.id === id);
  if (index !== -1) {
    alumniAccounts[index] = { id, firstName, lastName, email, phone, course, batch, studentId };
    filteredAlumni = [...alumniAccounts];
    renderAlumniAccounts();

    const modal = bootstrap.Modal.getInstance(document.getElementById('editAlumniModal'));
    modal.hide();

    alert('Alumni account updated successfully!');
  }
}

// ========================= Deletion =========================

// Confirm delete action
function confirmDeleteAlumni(id) {
  const alumni = alumniAccounts.find(a => a.id === id);
  if (!alumni) return;

  deleteTarget = id; // store target id
  deleteType = 'alumni'; // type of deletion

  const message = `Are you sure you want to delete <strong>${alumni.firstName} ${alumni.lastName}</strong>'s account?`;
  document.getElementById('deleteMessage').innerHTML = message;

  const modal = new bootstrap.Modal(document.getElementById('deleteConfirmModal'));
  modal.show();
}

// Perform deletion
function deleteAlumni(id) {
  alumniAccounts = alumniAccounts.filter(a => a.id !== id);
  filteredAlumni = [...alumniAccounts];
  renderAlumniAccounts();

  const modal = bootstrap.Modal.getInstance(document.getElementById('deleteConfirmModal'));
  modal.hide();

  alert('Alumni account deleted successfully!');
}

// ========================= Export Functions =========================

// Export alumni accounts to Excel using XLSX library
function exportAlumni() {
  if (alumniAccounts.length === 0) {
    alert('No alumni accounts to export');
    return;
  }

  // Map data into readable Excel format
  const exportData = alumniAccounts.map(alumni => ({
    'First Name': alumni.firstName,
    'Last Name': alumni.lastName,
    'Email': alumni.email,
    'Phone Number': alumni.phone,
    'Course': alumni.course,
    'Batch': alumni.batch,
    'Student ID': alumni.studentId
  }));

  const wb = XLSX.utils.book_new(); // create a new workbook
  const ws = XLSX.utils.json_to_sheet(exportData); // convert JSON to sheet

  // Optional: set column widths
  ws['!cols'] = [
    { wch: 15 }, { wch: 15 }, { wch: 30 }, { wch: 15 }, { wch: 25 }, { wch: 10 }, { wch: 15 }
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Alumni Accounts'); // add sheet to workbook

  const date = new Date().toISOString().split('T')[0]; // generate date
  const filename = `Alumni_Accounts_${date}.xlsx`;

  XLSX.writeFile(wb, filename); // download file

  alert('Alumni accounts exported successfully!');
}

// ========================= Faculty Functions =========================

// The faculty functions (add, edit, update, delete, export) work similarly to alumni
// with additional fields like role and username

// ========================= Pagination Functions =========================

// The pagination functions dynamically create page buttons and handle page changes
// for both alumni and faculty. They include "Previous" and "Next" buttons, ellipsis
// for large page sets, and highlight the active page.


// ========================= Initialization =========================

document.addEventListener('DOMContentLoaded', function() {
  // Confirm delete button listener
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', function() {
      if (deleteTarget && deleteType) {
        if (deleteType === 'alumni') deleteAlumni(deleteTarget);
        if (deleteType === 'faculty') deleteFaculty(deleteTarget);

        // Reset delete variables
        deleteTarget = null;
        deleteType = null;
      }
    });
  }

  // Search input event listeners
  document.getElementById('alumniSearch').addEventListener('input', filterAlumni);
  document.getElementById('facultySearch').addEventListener('input', filterFaculty);

  // Initial rendering
  renderAlumniAccounts();
  renderFacultyAccounts();
});
