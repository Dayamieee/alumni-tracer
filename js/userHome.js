// Purpose: render user home data (announcements, surveys, jobs, notifications) and handle actions.
document.addEventListener("DOMContentLoaded", () => {
  const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null"); // logged-in user or null

  // Header and quick UI elements
  const userNameEl = document.querySelector(".user-name"); // name in header
  const welcomeTitle = document.querySelector(".welcome-section h2"); // welcome title
  const logoutBtn = document.getElementById("logoutBtn"); // dropdown logout link
  const notifBadge = document.querySelector(".bi-bell + .badge"); // red badge on bell

  // Notifications modal elements
  const notificationsList = document.getElementById("notificationsList"); // list container
  const notificationsEmpty = document.getElementById("notificationsEmpty"); // empty-state message
  const notifCountLabel = document.getElementById("notifCountLabel"); // unread count label
  const markAllReadBtn = document.getElementById("markAllReadBtn"); // mark all read button

  // localStorage keys used across this page
  const notificationsKey = "userNotifications";
  const announcementsKey = "alumniAnnouncements";
  const surveysKey = "alumniSurveys";
  const jobsKey = "alumniJobs";
  const surveyDoneKey = "userSurveyDone";

  // Read notifications array from storage safely
  const getNotifications = () => {
    const raw = localStorage.getItem(notificationsKey); // raw JSON string
    if (!raw) return []; // fallback if nothing saved
    try {
      return JSON.parse(raw) || []; // parse JSON into array
    } catch {
      return []; // fallback on invalid JSON
    }
  };

  // Save notifications array to storage
  const setNotifications = (list) => {
    localStorage.setItem(notificationsKey, JSON.stringify(list));
  };

  // Add two example notifications if none exist yet
  const ensureSeedNotifications = () => {
    const existing = getNotifications();
    if (existing.length > 0) return;
    const seed = [
      {
        id: Date.now(),
        title: "Welcome to Alumni Tracer",
        body: "Your account is ready. Start exploring the dashboard.",
        time: "Just now",
        read: false
      },
      {
        id: Date.now() + 1,
        title: "Profile Reminder",
        body: "Complete your alumni profile to unlock more features.",
        time: "1 hour ago",
        read: false
      }
    ];
    setNotifications(seed);
  };

  // Update the red badge and unread label
  const updateBadge = (list) => {
    if (!notifBadge) return;
    const unread = list.filter((n) => !n.read).length;
    notifBadge.textContent = String(unread);
    notifBadge.style.display = unread > 0 ? "inline-block" : "none";
    if (notifCountLabel) {
      notifCountLabel.textContent = `${unread} unread`;
    }
  };

  // Render notifications inside the modal
  const renderNotifications = () => {
    if (!notificationsList || !notificationsEmpty) return;
    const list = getNotifications();
    notificationsList.innerHTML = "";

    if (list.length === 0) {
      notificationsEmpty.classList.remove("d-none");
      updateBadge(list);
      return;
    }

    notificationsEmpty.classList.add("d-none");
    list.forEach((notif) => {
      const item = document.createElement("div");
      item.className = `notification-item ${notif.read ? "" : "unread"}`.trim();
      item.innerHTML = `
        <div class="notification-title">${notif.title || "Notification"}</div>
        <div class="notification-body">${notif.body || ""}</div>
        <div class="d-flex justify-content-between align-items-center notification-actions">
          <div class="notification-time">${notif.time || ""}</div>
          <button class="btn btn-sm btn-outline-primary toggle-read-btn" data-id="${notif.id}">
            ${notif.read ? "Mark unread" : "Mark read"}
          </button>
        </div>
      `;
      notificationsList.appendChild(item);
    });

    updateBadge(list);
  };

  // Format dates for display (e.g., Jan 20, 2026)
  const formatDate = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  };

  // Render announcements + surveys in the Announcements card
  const renderAnnouncements = async () => {
    const listEl = document.getElementById("announcementsList");
    const emptyEl = document.getElementById("announcementsEmpty");
    if (!listEl || !emptyEl) return;

    let announcements = [];
    let surveys = [];
    let doneSurveyIds = [];

    // Try to get data from API first, fall back to localStorage
    try {
      const [annResp, survResp] = await Promise.allSettled([
        AnnouncementAPI.getAll(),
        SurveyAPI.getAll()
      ]);

      if (annResp.status === 'fulfilled') announcements = annResp.value;
      else announcements = JSON.parse(localStorage.getItem(announcementsKey) || "[]");

      if (survResp.status === 'fulfilled') surveys = survResp.value;
      else surveys = JSON.parse(localStorage.getItem(surveysKey) || "[]");
    } catch (e) {
      announcements = JSON.parse(localStorage.getItem(announcementsKey) || "[]");
      surveys = JSON.parse(localStorage.getItem(surveysKey) || "[]");
    }

    try {
      doneSurveyIds = JSON.parse(localStorage.getItem(surveyDoneKey) || "[]") || [];
    } catch { doneSurveyIds = []; }

    if (!Array.isArray(announcements)) announcements = [];
    if (!Array.isArray(surveys)) surveys = [];

    if (announcements.length === 0 && surveys.length === 0) {
      emptyEl.classList.remove("d-none");
      listEl.innerHTML = "";
      return;
    }

    emptyEl.classList.add("d-none");
    listEl.innerHTML = "";

    announcements.slice(0, 6).forEach((announcement) => {
      const item = document.createElement("div");
      item.className = "announcement-item p-3 border rounded";
      item.innerHTML = `
        <div class="announcement-title">${announcement.title || "Announcement"}</div>
        <div class="announcement-text">${announcement.content || ""}</div>
        <div class="announcement-time">Posted ${formatDate(announcement.created_at || announcement.createdAt || announcement.date) || "recently"}</div>
      `;
      listEl.appendChild(item);
    });

    surveys
      .filter((survey) => String(survey.status || "Active").toLowerCase() !== "completed")
      .filter((survey) => !doneSurveyIds.includes(survey.id))
      .slice(0, 4)
      .forEach((survey) => {
      const item = document.createElement("div");
      item.className = "announcement-item p-3 border rounded";
      item.innerHTML = `
        <div class="announcement-badge">Survey</div>
        <div class="announcement-title">${survey.title || "Survey"}</div>
        <div class="announcement-text">${survey.description || ""}</div>
        <div class="announcement-time">Deadline ${formatDate(survey.expiresAt || survey.deadline) || "TBA"}</div>
        <div class="announcement-actions">
          <button
            class="btn btn-sm btn-warning open-survey-btn"
            type="button"
            data-bs-toggle="modal"
            data-bs-target="#surveyModal"
            data-title="${survey.title || "Survey"}"
            data-link="${survey.link || ""}"
            data-id="${survey.id ?? ""}"
          >
            Open Survey
          </button>
        </div>
      `;
      listEl.appendChild(item);
    });
  };

  // Render jobs list from API or localStorage (admin-posted)
  const renderJobOpenings = async () => {
    const listEl = document.getElementById("jobOpeningsList");
    const emptyEl = document.getElementById("jobOpeningsEmpty");
    if (!listEl || !emptyEl) return;

    let jobs = [];
    try {
      const resp = await JobAPI.getAll();
      jobs = Array.isArray(resp) ? resp : [];
    } catch (e) {
      try { jobs = JSON.parse(localStorage.getItem(jobsKey) || "[]") || []; } catch { jobs = []; }
    }

    if (!Array.isArray(jobs) || jobs.length === 0) {
      emptyEl.classList.remove("d-none");
      listEl.innerHTML = "";
      return;
    }

    listEl.innerHTML = "";
    emptyEl.classList.add("d-none");
    jobs.slice(0, 6).forEach((job) => {
      const item = document.createElement("div");
      item.className = "job-item d-flex justify-content-between align-items-center p-3 border rounded";

      const title = document.createElement("span");
      title.textContent = job.title || "Job Opening";

      const link = document.createElement("a");
      link.className = "btn btn-warning";
      link.textContent = "Open";
      link.href = job.link || "#";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      if (!job.link) {
        link.classList.add("disabled");
        link.setAttribute("aria-disabled", "true");
        link.addEventListener("click", (event) => event.preventDefault());
      }

      item.appendChild(title);
      item.appendChild(link);
      listEl.appendChild(item);
    });
  };

  // Fill header name and welcome title
  if (currentUser && userNameEl) {
    const fullName = currentUser.name || [currentUser.firstName, currentUser.lastName].filter(Boolean).join(' ').trim();
    userNameEl.textContent = fullName || currentUser.email || 'User';
    if (welcomeTitle) welcomeTitle.textContent = `Welcome, ${fullName || 'User'}`;
  }

  // Initial page rendering
  ensureSeedNotifications();
  renderNotifications();
  renderAnnouncements();
  renderJobOpenings();

  // Survey modal elements
  const announcementsList = document.getElementById("announcementsList");
  const surveyModalTitle = document.getElementById("surveyModalTitle");
  const surveyModalLink = document.getElementById("surveyModalLink");
  const surveyModalOpen = document.getElementById("surveyModalOpen");
  const surveyModalDone = document.getElementById("surveyModalDone");
  let activeSurveyId = null;

  // Open survey modal and fill in title/link
  if (announcementsList) {
    announcementsList.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (!target.classList.contains("open-survey-btn")) return;

      const title = target.dataset.title || "Survey";
      const link = target.dataset.link || "";
      activeSurveyId = Number(target.dataset.id || "0") || null;

      if (surveyModalTitle) surveyModalTitle.textContent = title;
      if (surveyModalLink) surveyModalLink.value = link;
      if (surveyModalOpen) {
        surveyModalOpen.href = link || "#";
        surveyModalOpen.classList.toggle("disabled", !link);
        surveyModalOpen.setAttribute("aria-disabled", link ? "false" : "true");
      }
    });
  }

  // Mark the active survey as done for this user
  if (surveyModalDone) {
    surveyModalDone.addEventListener("click", () => {
      if (!activeSurveyId) return;
      let doneIds = [];
      try {
        doneIds = JSON.parse(localStorage.getItem(surveyDoneKey) || "[]");
        if (!Array.isArray(doneIds)) doneIds = [];
      } catch {
        doneIds = [];
      }
      if (!doneIds.includes(activeSurveyId)) {
        doneIds.push(activeSurveyId);
        localStorage.setItem(surveyDoneKey, JSON.stringify(doneIds));
      }
      renderAnnouncements();
      const modalEl = document.getElementById("surveyModal");
      if (modalEl) {
        const modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
        modal.hide();
      }
    });
  }

  // Toggle read/unread state for a single notification
  if (notificationsList) {
    notificationsList.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (!target.classList.contains("toggle-read-btn")) return;

      const id = Number(target.dataset.id);
      if (!id) return;
      const list = getNotifications();
      const updated = list.map((n) =>
        n.id === id ? { ...n, read: !n.read } : n
      );
      setNotifications(updated);
      renderNotifications();
    });
  }

  // Mark all notifications as read
  if (markAllReadBtn) {
    markAllReadBtn.addEventListener("click", () => {
      const list = getNotifications().map((n) => ({ ...n, read: true }));
      setNotifications(list);
      renderNotifications();
    });
  }

  // Log out and return to login page
  if (logoutBtn) {
    logoutBtn.addEventListener("click", (event) => {
      event.preventDefault();
      localStorage.removeItem("currentUser");
      window.location.href = "login.html";
    });
  }
});
