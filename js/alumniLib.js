// Purpose: manage and render the alumni library list.
// ================= STATE VARIABLES =================
let alumniData = [];
let filteredData = [];
let selectedAlumni = new Set();
let currentPage = 1;
let pageSize = 10;
let totalCount = 0;

// ================= FETCH DATA =================
async function fetchAlumni() {
  const searchTerm = document.getElementById("searchInput").value.toLowerCase();
  const courseFilter = document.getElementById("courseFilter").value;
  const yearFilter = document.getElementById("yearFilter").value;

  try {
    const filters = {};
    if (courseFilter) filters.program = courseFilter;
    if (yearFilter) filters.batch_year = yearFilter;

    // Use AlumniProfileAPI (which uses Supabase directly)
    const { data, count } = await AlumniProfileAPI.getAll(currentPage, pageSize, filters);
    
    alumniData = data.map(profile => ({
      id: profile.id,
      name: `${profile.first_name} ${profile.last_name || ''}`,
      email: profile.email || 'N/A',
      phone: profile.phone || 'N/A',
      course: profile.program || profile.course || 'N/A',
      batch: profile.batch_year || 'N/A',
      studentId: profile.student_id || 'N/A'
    }));

    filteredData = alumniData;
    totalCount = count || data.length;

    renderTable();
    renderPagination();
  } catch (error) {
    console.error('Failed to fetch alumni:', error);
    // Fallback or show error
  }
}

// ================= FILTER FUNCTION =================
function filterData() {
  currentPage = 1;
  fetchAlumni();
}

// ================= TABLE RENDER =================
function renderTable() {
  const tbody = document.getElementById("alumniTableBody");

  if (filteredData.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center">No alumni found</td>
      </tr>
    `;
  } else {
    tbody.innerHTML = filteredData.map(alumni => `
      <tr>
        <td>
          <input type="checkbox"
            ${selectedAlumni.has(alumni.id) ? "checked" : ""}
            onchange="toggleSelect(${alumni.id})">
        </td>
        <td>${alumni.name}</td>
        <td>${alumni.email}</td>
        <td>${alumni.phone}</td>
        <td>${alumni.course}</td>
        <td>${alumni.batch}</td>
        <td>${alumni.studentId}</td>
        <td>
          <button class="btn btn-sm btn-primary" onclick="viewAlumni('${alumni.id}')">
            <i class="bi bi-eye"></i>
            <span>View</span>
          </button>
        </td>
      </tr>
    `).join("");
  }

  updateResultsCount();
  updatePaginationInfo();
  updateSelectAllCheckbox();
}

// ================= PAGINATION =================
function renderPagination() {
  const paginationControls = document.getElementById("paginationControls");
  const totalPages = Math.ceil(totalCount / pageSize);

  if (totalPages <= 1) {  // No pagination if only 1 page
    paginationControls.innerHTML = "";
    return;
  }

  let html = "";

  // Previous button
  html += `<li class="page-item"><a class="page-link" onclick="changePage(${currentPage - 1})">&laquo;</a></li>`;

  // Page numbers
  for (let i = 1; i <= totalPages; i++) {
    html += `<li class="page-item ${i === currentPage ? "active" : ""}">
               <a class="page-link" onclick="changePage(${i})">${i}</a>
             </li>`;
  }

  // Next button
  html += `<li class="page-item"><a class="page-link" onclick="changePage(${currentPage + 1})">&raquo;</a></li>`;

  paginationControls.innerHTML = html;
}

// Change current page
function changePage(page) {
  const totalPages = Math.ceil(totalCount / pageSize);
  if (page < 1 || page > totalPages) return;
  currentPage = page;
  fetchAlumni();
}

// ================= PAGE SIZE =================
function changePageSize() {
  pageSize = parseInt(document.getElementById("pageSizeSelect").value);
  currentPage = 1;
  fetchAlumni();
}

// ================= RESULTS INFO =================
function updateResultsCount() {
  document.getElementById("resultsCount").textContent =
    `Showing ${totalCount} alumni`;
}

function updatePaginationInfo() {
  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalCount);
  document.getElementById("paginationInfo").textContent =
    `Showing ${start}-${end} of ${totalCount} alumni`;
}

// ================= SELECTION =================
// Toggle individual checkbox
function toggleSelect(id) {
  if (selectedAlumni.has(id)) {
    selectedAlumni.delete(id);
  } else {
    selectedAlumni.add(id);
  }
  updateSelectAllCheckbox();
}

// Toggle all checkboxes on current page
function toggleSelectAll() {
  const checkbox = document.getElementById("selectAll");
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const pageData = filteredData.slice(startIndex, endIndex);

  if (checkbox.checked) {
    pageData.forEach(a => selectedAlumni.add(a.id));
  } else {
    pageData.forEach(a => selectedAlumni.delete(a.id));
  }

  renderTable(); // Refresh table to reflect changes
}

// Update "Select All" checkbox state
function updateSelectAllCheckbox() {
  const checkbox = document.getElementById("selectAll");
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const pageData = filteredData.slice(startIndex, endIndex);

  // Checked only if all rows on page are selected
  checkbox.checked =
    pageData.length > 0 &&
    pageData.every(a => selectedAlumni.has(a.id));
}

// ================= VIEW MODAL =================
async function viewAlumni(id) {
  try {
    const profile = await AlumniProfileAPI.getById(id);
    if (!profile) return;

    document.getElementById("alumniDetailsBody").innerHTML = `
      <div class="modal-detail-grid">
        <div class="modal-detail-item"><div class="modal-detail-label">Full Name</div><div class="modal-detail-value">${profile.first_name} ${profile.last_name || ''}</div></div>
        <div class="modal-detail-item"><div class="modal-detail-label">Email</div><div class="modal-detail-value">${profile.email || 'N/A'}</div></div>
        <div class="modal-detail-item"><div class="modal-detail-label">Phone</div><div class="modal-detail-value">${profile.phone || 'N/A'}</div></div>
        <div class="modal-detail-item"><div class="modal-detail-label">Course</div><div class="modal-detail-value">${profile.program || profile.course || 'N/A'}</div></div>
        <div class="modal-detail-item"><div class="modal-detail-label">Batch</div><div class="modal-detail-value">${profile.batch_year || 'N/A'}</div></div>
        <div class="modal-detail-item"><div class="modal-detail-label">Student ID</div><div class="modal-detail-value">${profile.student_id || 'N/A'}</div></div>
      </div>
    `;

    const modal = new bootstrap.Modal(document.getElementById("viewAlumniModal"));
    modal.show();
  } catch (error) {
    console.error('Failed to fetch alumni details:', error);
  }
}

// ================= RESET FILTERS =================
function resetFilters() {
  document.getElementById("searchInput").value = "";
  document.getElementById("courseFilter").value = "";
  document.getElementById("yearFilter").value = "";
  filterData(); // Apply filter again (will show all data)
}

// ================= EXPORT CSV =================
// Export current filteredData as CSV
function exportData() {
  if (filteredData.length === 0) {
    alert("No data to export!");
    return;
  }

  const headers = ["Name", "Email", "Phone", "Course", "Batch", "Student ID"];
  const rows = filteredData.map(a =>
    [a.name, a.email, a.phone, a.course, a.batch, a.studentId]
      .map(v => `"${v}"`).join(",") // Wrap values in quotes
  );

  const csv = [headers.join(","), ...rows].join("\n");

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "alumni_export.csv";
  a.click();

  URL.revokeObjectURL(url); // Clean up
}

// ================= EVENT LISTENERS =================
document.getElementById("searchInput").addEventListener("input", filterData);
document.getElementById("courseFilter").addEventListener("change", filterData);
document.getElementById("yearFilter").addEventListener("change", filterData);

// Initialize table and pagination on page load
document.addEventListener("DOMContentLoaded", () => {
  fetchAlumni();
});
