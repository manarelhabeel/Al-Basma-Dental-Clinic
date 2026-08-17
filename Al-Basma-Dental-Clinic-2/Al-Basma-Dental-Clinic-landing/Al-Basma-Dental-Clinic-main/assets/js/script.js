'use strict';

/**
 * Al-Basma Dental Clinic Management System
 * Main JavaScript File
 */

/**
 * addEvent on element
 */

const addEventOnElem = function (elem, type, callback) {
  if (elem.length > 1) {
    for (let i = 0; i < elem.length; i++) {
      elem[i].addEventListener(type, callback);
    }
  } else {
    elem.addEventListener(type, callback);
  }
}



/**
 * navbar toggle
 */

const navbar = document.querySelector("[data-navbar]");
const navbarLinks = document.querySelectorAll("[data-nav-link]");
const navbarToggler = document.querySelector("[data-nav-toggler]");

const toggleNav = function () {
  navbar.classList.toggle("active");
  navbarToggler.classList.toggle("active");
}

addEventOnElem(navbarToggler, "click", toggleNav);

const closeNav = function () {
  navbar.classList.remove("active");
  navbarToggler.classList.remove("active");
}

addEventOnElem(navbarLinks, "click", closeNav);



/**
 * header active
 */

const header = document.querySelector("[data-header]");
const backTopBtn = document.querySelector("[data-back-top-btn]");

window.addEventListener("scroll", function () {
  if (window.scrollY >= 100) {
    header.classList.add("active");
    backTopBtn.classList.add("active");
  } else {
    header.classList.remove("active");
    backTopBtn.classList.remove("active");
  }
});



/**
 * appointment management (simple front-end module)
 */

/**
 * Toast Notification Function (reuse from auth.js if available, otherwise define here)
 */
function showToast(message, type = 'info') {
  // Create toast container if it doesn't exist
  let toastContainer = document.querySelector('.toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }

  // Create toast element
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  // Icon mapping
  const icons = {
    success: 'checkmark-circle',
    error: 'close-circle',
    warning: 'warning',
    info: 'information-circle'
  };

  const iconName = icons[type] || icons.info;

  // Toast content
  const toastContent = document.createElement('div');
  toastContent.className = 'toast-content';
  toastContent.textContent = message;

  const iconElement = document.createElement('ion-icon');
  iconElement.setAttribute('name', `${iconName}-outline`);
  iconElement.className = 'toast-icon';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'toast-close';
  closeBtn.setAttribute('aria-label', 'Close');
  
  const closeIcon = document.createElement('ion-icon');
  closeIcon.setAttribute('name', 'close');
  closeBtn.appendChild(closeIcon);

  toast.appendChild(iconElement);
  toast.appendChild(toastContent);
  toast.appendChild(closeBtn);

  // Add to container
  toastContainer.appendChild(toast);

  // Close button handler
  closeBtn.addEventListener('click', () => {
    removeToast(toast);
  });

  // Auto remove after 5 seconds
  setTimeout(() => {
    removeToast(toast);
  }, 5000);
}

function removeToast(toast) {
  toast.classList.add('hide');
  setTimeout(() => {
    toast.remove();
    const container = document.querySelector('.toast-container');
    if (container && container.children.length === 0) {
      container.remove();
    }
  }, 300);
}

/**
 * Check if user is authenticated
 */
function isAuthenticated() {
  const session = JSON.parse(localStorage.getItem('albasma-session') || sessionStorage.getItem('albasma-session') || 'null');
  return session && session.loggedIn === true;
}

/**
 * Show authentication modal
 */
function showAuthModal() {
  const modal = document.getElementById('auth-modal');
  if (modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
}

/**
 * Hide authentication modal
 */
function hideAuthModal() {
  const modal = document.getElementById('auth-modal');
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}

/**
 * Update header based on auth status
 */
function updateHeaderAuthStatus() {
  const loginBtn = document.getElementById('login-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const isLoggedIn = isAuthenticated();

  if (loginBtn) {
    loginBtn.style.display = isLoggedIn ? 'none' : 'block';
  }
  if (logoutBtn) {
    logoutBtn.style.display = isLoggedIn ? 'block' : 'none';
  }
}

/**
 * Handle logout
 */
function handleLogout() {
  // Remove session data
  localStorage.removeItem('albasma-session');
  sessionStorage.removeItem('albasma-session');
  
  // Remove auth token
  localStorage.removeItem('auth_token');
  
  // Remove user data
  localStorage.removeItem('user_data');
  
  // Redirect to login page
  window.location.href = 'login.html';
}

const appointmentsForm = document.querySelector("#appointments-form");
const appointmentsTbody = document.querySelector("#appointments-body");
const clearAppointmentsBtn = document.querySelector("#clear-appointments-btn");
const quickAppointmentForm = document.querySelector("#quick-appointment-form");
const doctorSelect = document.querySelector("#appt-doctor");

const STORAGE_KEY = "albasma-appointments";

/**
 * Get auth token from localStorage
 */
function getAuthToken() {
  return localStorage.getItem('auth_token');
}

/**
 * Load doctors from API
 */
async function loadDoctors() {
  if (!doctorSelect) return;

  try {
    const token = getAuthToken();
    
    // If user is not authenticated, show dummy data
    if (!token || !isAuthenticated()) {
      doctorSelect.innerHTML = '<option value="">Select a doctor</option>';
      
      // Add dummy doctors
      const dummyDoctors = [
        { id: 1, name: 'Dr. Ahmad Al-Masri' },
        { id: 2, name: 'Dr. Khalid Al-Hamad' },
        { id: 3, name: 'Dr. Omar Al-Zahra' }
      ];
      
      dummyDoctors.forEach(doctor => {
        const option = document.createElement('option');
        option.value = doctor.id;
        option.textContent = doctor.name;
        doctorSelect.appendChild(option);
      });
      return;
    }

    const response = await fetch('http://127.0.0.1:8000/api/doctors', {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to load doctors');
    }

    const data = await response.json();
    
    // Clear existing options except the first one
    doctorSelect.innerHTML = '<option value="">Select a doctor</option>';
    
    // Add doctors to select
    if (data.data && Array.isArray(data.data)) {
      data.data.forEach(doctor => {
        const option = document.createElement('option');
        option.value = doctor.id;
        option.textContent = doctor.name || doctor.user?.name || `Doctor ${doctor.id}`;
        doctorSelect.appendChild(option);
      });
    } else if (Array.isArray(data)) {
      data.forEach(doctor => {
        const option = document.createElement('option');
        option.value = doctor.id;
        option.textContent = doctor.name || doctor.user?.name || `Doctor ${doctor.id}`;
        doctorSelect.appendChild(option);
      });
    }
  } catch (error) {
    console.error('Error loading doctors:', error);
    // Only show error toast if user is authenticated
    if (isAuthenticated()) {
      showToast('Failed to load doctors list', 'error');
    }
    
    // Show dummy data as fallback
    doctorSelect.innerHTML = '<option value="">Select a doctor</option>';
    const dummyDoctors = [
      { id: 1, name: 'Dr. Ahmad Al-Masri' },
      { id: 2, name: 'Dr. Khalid Al-Hamad' },
      { id: 3, name: 'Dr. Omar Al-Zahra' }
    ];
    
    dummyDoctors.forEach(doctor => {
      const option = document.createElement('option');
      option.value = doctor.id;
      option.textContent = doctor.name;
      doctorSelect.appendChild(option);
    });
  }
}

const loadAppointments = function () {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    // Failed to parse appointments from storage - reset to empty array
    return [];
  }
};

const saveAppointments = function (items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};

let appointments = [];

/**
 * Fetch appointments from API
 */
async function fetchAppointments() {
  const token = getAuthToken();
  if (!token) {
    appointments = [];
    renderAppointments();
    return;
  }

  try {
    const response = await fetch('http://127.0.0.1:8000/api/appointments', {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to load appointments');
    }

    const data = await response.json();
    
    // Handle different response structures
    if (data.data && Array.isArray(data.data)) {
      appointments = data.data;
    } else if (Array.isArray(data)) {
      appointments = data;
    } else {
      appointments = [];
    }

    renderAppointments();
  } catch (error) {
    console.error('Error fetching appointments:', error);
    appointments = [];
    renderAppointments();
    // Don't show error toast if user is not authenticated
    if (isAuthenticated()) {
      showToast('Failed to load appointments', 'error');
    }
  }
}

const createStatusPill = function (status) {
  const span = document.createElement("span");
  span.textContent = status;
  span.classList.add("status-pill", `status-${status}`);
  return span;
};

const renderAppointments = function () {
  if (!appointmentsTbody) return;
  appointmentsTbody.innerHTML = "";

  if (appointments.length === 0) {
    const tr = document.createElement("tr");
    const emptyTd = document.createElement("td");
    emptyTd.colSpan = 6;
    emptyTd.textContent = "No appointments found";
    emptyTd.style.textAlign = "center";
    emptyTd.style.padding = "40px";
    emptyTd.style.color = "var(--sonic-silver)";
    tr.appendChild(emptyTd);
    appointmentsTbody.appendChild(tr);
    return;
  }

  appointments.forEach(function (appt, index) {
    const tr = document.createElement("tr");

    // Doctor name - from doctor object or user object
    const doctorTd = document.createElement("td");
    doctorTd.textContent = appt.doctor?.name || appt.doctor?.user?.name || appt.doctor_name || "Not Assigned";

    // Date
    const dateTd = document.createElement("td");
    dateTd.textContent = appt.date || appt.appointment_date || "";

    // Time
    const timeTd = document.createElement("td");
    timeTd.textContent = appt.time || appt.appointment_time || "";

    // Reason/Service
    const serviceTd = document.createElement("td");
    serviceTd.textContent = appt.reason || appt.service || "";

    // Status
    const statusTd = document.createElement("td");
    const status = appt.status || "Scheduled";
    statusTd.appendChild(createStatusPill(status));

    // Actions
    const actionsTd = document.createElement("td");
    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.textContent = "Delete";
    deleteBtn.classList.add("action-btn", "delete");
    deleteBtn.addEventListener("click", async function () {
      const appointmentId = appt.id;
      if (!appointmentId) {
        showToast('Error: Appointment ID not found', 'error');
        return;
      }
      await deleteAppointment(appointmentId);
    });
    actionsTd.appendChild(deleteBtn);

    tr.appendChild(doctorTd);
    tr.appendChild(dateTd);
    tr.appendChild(timeTd);
    tr.appendChild(serviceTd);
    tr.appendChild(statusTd);
    tr.appendChild(actionsTd);

    appointmentsTbody.appendChild(tr);
  });
};

/**
 * Delete appointment from API
 */
async function deleteAppointment(appointmentId) {
  const token = getAuthToken();
  if (!token) {
    showToast('Please log in first', 'error');
    return;
  }

  if (!confirm('Are you sure you want to delete this appointment?')) {
    return;
  }

  try {
    const response = await fetch(`http://127.0.0.1:8000/api/appointments/${appointmentId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to delete appointment');
    }

    showToast('Appointment deleted successfully', 'success');
    await fetchAppointments();
  } catch (error) {
    console.error('Error deleting appointment:', error);
    showToast('Failed to delete appointment', 'error');
  }
}

// Load appointments on page load
if (appointmentsTbody) {
  fetchAppointments();
}


if (appointmentsForm) {
  appointmentsForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    // Check authentication
    if (!isAuthenticated()) {
      showAuthModal();
      return;
    }

    const token = getAuthToken();
    if (!token) {
      showToast('Please log in first', 'error');
      showAuthModal();
      return;
    }

    const formData = new FormData(appointmentsForm);
    const doctorId = formData.get("doctor_id");
    const date = formData.get("date");
    const time = formData.get("time");
    const reason = formData.get("reason");

    if (!doctorId || !date || !time || !reason) {
      showToast('Please fill in all required fields', 'warning');
      return;
    }

    // Disable submit button
    const submitButton = appointmentsForm.querySelector('button[type="submit"]');
    const originalButtonText = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = 'Saving...';

    try {
      const appointmentData = {
        doctor_id: parseInt(doctorId),
        date: date,
        time: time,
        reason: reason
      };

      const response = await fetch('http://127.0.0.1:8000/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(appointmentData)
      });

      const contentType = response.headers.get('content-type');
      
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        throw new Error('Server returned invalid response');
      }

      if (!response.ok) {
        const errorData = await response.json();
        const errorMessage = errorData.message || errorData.error || 'Failed to create appointment';
        // Show error toast immediately
        showToast(errorMessage, 'error');
        return;
      }

      const data = await response.json();
      
      showToast('Appointment created successfully!', 'success');
      
      // Reset form
      appointmentsForm.reset();
      
      // Reload appointments from API
      await fetchAppointments();
      
    } catch (error) {
      console.error('Error creating appointment:', error);
      // Only show toast if not already shown (for API errors)
      if (!error.message || error.message === 'Server returned invalid response') {
        showToast(error.message || 'Failed to create appointment. Please try again','error');
      }
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText;
    }
  });
}

if (quickAppointmentForm && appointmentsForm) {
  quickAppointmentForm.addEventListener("submit", function (event) {
    event.preventDefault();

    // Check authentication
    if (!isAuthenticated()) {
      showAuthModal();
      return;
    }

    const patientInput = quickAppointmentForm.querySelector("input[name='patient_name']");
    const nameValue = patientInput ? patientInput.value.trim() : "";
    if (!nameValue) return;

    const today = new Date();
    const isoDate = today.toISOString().slice(0, 10);
    const time = today.toTimeString().slice(0, 5);

    const newAppointment = {
      patient: nameValue,
      doctor: "Unassigned",
      date: isoDate,
      time: time,
      service: "General Checkup",
      status: "Scheduled"
    };

    appointments.push(newAppointment);
    saveAppointments(appointments);
    renderAppointments();
    quickAppointmentForm.reset();
  });
}

if (clearAppointmentsBtn) {
  clearAppointmentsBtn.addEventListener("click", function () {
    if (!appointments.length) return;
    if (!confirm("Clear all appointments from this browser?")) return;
    appointments = [];
    saveAppointments(appointments);
    renderAppointments();
  });
}

/**
 * Contact Form Handler
 */
function initContactForm() {
  const contactForm = document.querySelector('#contact-form');
  
  if (!contactForm) return;

  contactForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const formData = new FormData(contactForm);
    const name = formData.get('name');
    const email = formData.get('email');
    const message = formData.get('message');

    if (!name || !email || !message) {
      showToast('Please fill in all required fields', 'warning');
      return;
    }

    // Disable submit button
    const submitButton = contactForm.querySelector('button[type="submit"]');
    const originalButtonText = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = 'Sending...';

    try {
      const contactData = {
        name: name,
        email: email,
        message: message
      };

      const response = await fetch('http://127.0.0.1:8000/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(contactData)
      });

      const contentType = response.headers.get('content-type');
      
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        throw new Error('Server returned invalid response');
      }

      if (!response.ok) {
        const errorData = await response.json();
        const errorMessage = errorData.message || errorData.error || 'Failed to send the message';
        showToast(errorMessage, 'error');
        submitButton.disabled = false;
        submitButton.textContent = originalButtonText;
        return;
      }

      const data = await response.json();
      
      // Reset form first
      contactForm.reset();
      
      // Show success message from API or default message
      const successMessage = data.message || 'Message sent successfully!';
      console.log('Showing toast with message:', successMessage);
      showToast(successMessage, 'success');
      
    } catch (error) {
      console.error('Error sending message:', error);
      showToast(error.message || 'Failed to send the message. Please try again', 'error');
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText;
    }
  });
}

/**
 * Initialize authentication features
 */
document.addEventListener('DOMContentLoaded', function() {
  // Initialize header auth status
  updateHeaderAuthStatus();

  // Load doctors from API
  loadDoctors();

  // Load appointments from API
  fetchAppointments();

  // Initialize contact form
  initContactForm();

  // Logout button handler
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleLogout);
  }

  // Modal close handlers
  const authModalClose = document.getElementById('auth-modal-close');
  const authModal = document.getElementById('auth-modal');
  if (authModalClose) {
    authModalClose.addEventListener('click', hideAuthModal);
  }
  if (authModal) {
    authModal.addEventListener('click', function(e) {
      if (e.target.classList.contains('auth-modal-overlay')) {
        hideAuthModal();
      }
    });
  }

  // Close modal on Escape key
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && authModal && authModal.classList.contains('active')) {
      hideAuthModal();
    }
  });
});



/**
 * Language Translation System
 */
