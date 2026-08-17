// API Configuration
const API_BASE_URL = window.API_BASE_URL || 'http://127.0.0.1:8000/api';

// Cache System - تخزين مؤقت لمنع الاستدعاءات المكررة
const dataCache = {
    appointments: null,
    cacheTime: 30000, // 30 ثانية
    lastUpdate: {},
    
    clearCache(key = null) {
        if (key) {
            this[key] = null;
            this.lastUpdate[key] = null;
        } else {
            this.appointments = null;
            this.lastUpdate = {};
        }
    },
    
    isCacheValid(key) {
        if (!this[key] || !this.lastUpdate[key]) {
            return false;
        }
        const now = Date.now();
        const cacheAge = now - this.lastUpdate[key];
        return cacheAge < this.cacheTime;
    },
    
    setCache(key, data) {
        this[key] = data;
        this.lastUpdate[key] = Date.now();
    },
    
    getCache(key) {
        if (this.isCacheValid(key)) {
            return this[key];
        }
        return null;
    }
};

// Get Token from localStorage
function getToken() {
    const token = localStorage.getItem('token');
    if (!token) {
        console.warn('No token found in localStorage');
    }
    return token || '';
}

// Get API Headers with Token
function getApiHeaders(includeContentType = true) {
    const headers = {};
    
    if (includeContentType) {
        headers['Content-Type'] = 'application/json';
    }
    
    const token = getToken();
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    return headers;
}

// Check if user is logged in and is a doctor
function checkAuth() {
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    const userRole = localStorage.getItem('userRole');
    const currentPage = window.location.pathname;
    
    // Redirect to login if not logged in
    if (currentPage.includes('doctor-dashboard.html') && !isLoggedIn) {
        window.location.href = 'login.html';
        return;
    }
    
    // Redirect if admin tries to access doctor dashboard
    if (currentPage.includes('doctor-dashboard.html') && userRole !== 'doctor') {
        window.location.href = 'admin-dashboard.html';
        return;
    }
    
    // Redirect to doctor dashboard if doctor is on login page
    if (currentPage.includes('login.html') && isLoggedIn && userRole === 'doctor') {
        window.location.href = 'doctor-dashboard.html';
        return;
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    
    // Dashboard initialization
    if (document.getElementById('appointments-page')) {
        initDashboard();
    }
    
    // Update profile name
    updateProfileName();
    
    // Setup sidebar
    setupSidebar();
});

// Update Profile Name
function updateProfileName() {
    const userName = localStorage.getItem('userName');
    const phone = localStorage.getItem('phone');
    const role = localStorage.getItem('userRole');
    const profileName = document.getElementById('profile-name');
    
    if (profileName) {
        if (userName) {
            profileName.textContent = userName;
        } else if (phone) {
            const roleNames = {
                'admin': 'المدير',
                'doctor': 'الطبيب'
            };
            profileName.textContent = roleNames[role] || 'الطبيب';
        }
    }
}

// Logout Function - Opens confirmation modal
function logout() {
    const modal = document.getElementById('logout-modal');
    if (modal) {
        modal.classList.add('active');
    }
}

// Confirm Logout - Actually performs logout
function confirmLogout() {
    // حذف جميع بيانات المستخدم والتوكن
    console.log('Logging out...');
    console.log('Token before logout:', localStorage.getItem('token'));
    
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('phone');
    localStorage.removeItem('userRole');
    localStorage.removeItem('token'); // حذف التوكن
    localStorage.removeItem('userId');
    localStorage.removeItem('userName');
    
    // التأكد من حذف التوكن
    const remainingToken = localStorage.getItem('token');
    if (remainingToken) {
        console.warn('Token still exists after removal, clearing all storage...');
        localStorage.clear();
    } else {
        console.log('Token successfully removed from localStorage');
    }
    
    window.location.href = 'login.html';
}

// Setup Sidebar
function setupSidebar() {
    const menuToggle = document.getElementById('menu-toggle');
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const sidebar = document.getElementById('sidebar');
    
    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('active');
        });
    }
    
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', () => {
            sidebar.classList.toggle('collapsed');
        });
    }
}

// Initialize Dashboard
function initDashboard() {
    loadDashboardStats();
    loadAllAppointments();
}

// Store all appointments for filtering (only doctor's appointments)
let allAppointments = [];

// Get current doctor ID
function getDoctorId() {
    return localStorage.getItem('userId') || '';
}

// Filter appointments by doctor ID
function filterDoctorAppointments(appointments) {
    const doctorId = getDoctorId();
    const doctorName = localStorage.getItem('userName');
    const doctorPhone = localStorage.getItem('phone');
    
    console.log('=== Filtering Doctor Appointments ===');
    console.log('Doctor ID from localStorage:', doctorId);
    console.log('Doctor Name:', doctorName);
    console.log('Doctor Phone:', doctorPhone);
    console.log('Total appointments received:', appointments.length);
    
    if (!doctorId && !doctorName && !doctorPhone) {
        console.warn('No doctor information found');
        // Return all appointments if we can't identify the doctor
        // This should not happen in production, but helps with debugging
        return appointments;
    }
    
    // Filter appointments where doctor matches current doctor
    const filtered = appointments.filter(appointment => {
        // Check doctor_id first (API returns doctor_id directly)
        if (appointment.doctor_id && doctorId) {
            const matches = appointment.doctor_id.toString() === doctorId.toString();
            if (matches) {
                console.log('Matched by doctor_id:', appointment.doctor_id, appointment.id);
            }
            return matches;
        }
        
        // Fallback: check doctor object if exists
        if (appointment.doctor) {
            // If doctor is an object, check id, email, phone, or name
            if (typeof appointment.doctor === 'object') {
                // Check by ID first (most reliable)
                if (doctorId && appointment.doctor.id) {
                    const matches = appointment.doctor.id.toString() === doctorId.toString();
                    if (matches) {
                        console.log('Matched by doctor.id:', appointment.doctor.id, appointment.id);
                    }
                    return matches;
                }
                // Check by phone
                if (doctorPhone && appointment.doctor.phone) {
                    return appointment.doctor.phone === doctorPhone;
                }
                // Check by name
                if (appointment.doctor.name && doctorName) {
                    return appointment.doctor.name === doctorName;
                }
            }
            
            // If doctor is a string/name, try to match by name or phone
            if (typeof appointment.doctor === 'string') {
                if (doctorName && appointment.doctor.includes(doctorName)) {
                    return true;
                }
                if (doctorPhone && appointment.doctor.includes(doctorPhone)) {
                    return true;
                }
            }
        }
        
        // If we can't match, exclude the appointment (safer approach)
        return false;
    });
    
    console.log('Filtered appointments count:', filtered.length);
    return filtered;
}

// Load Dashboard Statistics (Doctor's appointments only) - مع استخدام الكاش
async function loadDashboardStats() {
    // التحقق من الكاش أولاً
    let appointments = dataCache.getCache('appointments');
    
    if (!appointments) {
        try {
            const headers = getApiHeaders(false);
            const token = getToken();
            
            console.log('=== Loading Dashboard Stats ===');
            console.log('API URL:', `${API_BASE_URL}/appointments`);
            console.log('Token exists:', !!token);
            console.log('Token (first 20 chars):', token ? token.substring(0, 20) + '...' : 'No token');
            console.log('Headers:', headers);
            
            const response = await fetch(`${API_BASE_URL}/appointments`, {
                method: 'GET',
                headers: headers
            });
            
            if (!response.ok) {
                if (response.status === 401) {
                    showMessage('انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.', 'error');
                    localStorage.clear();
                    window.location.href = 'login.html';
                    return;
                }
                throw new Error(`خطأ ${response.status}: ${response.statusText}`);
            }
            
            appointments = await response.json();
            // حفظ في الكاش
            dataCache.setCache('appointments', appointments);
            
        } catch (error) {
            console.error('Error loading stats:', error);
            showMessage('حدث خطأ أثناء تحميل الإحصائيات', 'error');
            return;
        }
    }
    
    // Filter to only show doctor's appointments
    const doctorAppointments = filterDoctorAppointments(appointments);
    
    const total = doctorAppointments.length;
    const approved = doctorAppointments.filter(a => a.status === 'approved').length;
    const pending = doctorAppointments.filter(a => a.status === 'pending').length;
    const rejected = doctorAppointments.filter(a => a.status === 'rejected').length;
    
    // Update stats
    const totalEl = document.getElementById('total-appointments');
    const approvedEl = document.getElementById('approved-appointments');
    const pendingEl = document.getElementById('pending-appointments');
    const rejectedEl = document.getElementById('rejected-appointments');
    
    if (totalEl) totalEl.textContent = total;
    if (approvedEl) approvedEl.textContent = approved;
    if (pendingEl) pendingEl.textContent = pending;
    if (rejectedEl) rejectedEl.textContent = rejected;
    
    // Update badge
    const badge = document.getElementById('appointments-badge');
    if (badge) {
        badge.textContent = pending;
    }
}

// Load All Appointments (Doctor's appointments only) - مع استخدام الكاش
async function loadAllAppointments() {
    // التحقق من الكاش أولاً
    let appointments = dataCache.getCache('appointments');
    
    if (!appointments) {
        try {
            const headers = getApiHeaders(false);
            const token = getToken();
            
            console.log('=== Loading All Appointments ===');
            console.log('API URL:', `${API_BASE_URL}/appointments`);
            console.log('Token exists:', !!token);
            console.log('Token (first 20 chars):', token ? token.substring(0, 20) + '...' : 'No token');
            console.log('Headers:', headers);
            console.log('Authorization header:', headers['Authorization'] ? headers['Authorization'].substring(0, 30) + '...' : 'Not found');
            
            const response = await fetch(`${API_BASE_URL}/appointments`, {
                method: 'GET',
                headers: headers
            });
            
            if (!response.ok) {
                if (response.status === 401) {
                    showMessage('انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.', 'error');
                    localStorage.clear();
                    window.location.href = 'login.html';
                    return;
                }
                const errorData = await response.json().catch(() => ({ message: `خطأ ${response.status}: ${response.statusText}` }));
                throw new Error(errorData.message || errorData.error || 'حدث خطأ أثناء تحميل المواعيد');
            }
            
            appointments = await response.json();
            
            console.log('Appointments received from API:', appointments);
            console.log('Number of appointments:', appointments.length);
            
            // حفظ في الكاش
            dataCache.setCache('appointments', appointments);
            
        } catch (error) {
            console.error('Error loading appointments:', error);
            showMessage(error.message || 'لا يمكن الاتصال بالخادم', 'error');
            return;
        }
    }
    
    console.log('Appointments from cache/API:', appointments);
    console.log('Number of appointments:', appointments.length);
    
    // Filter to only show doctor's appointments
    const doctorAppointments = filterDoctorAppointments(appointments);
    
    console.log('Doctor appointments after filtering:', doctorAppointments);
    
    // Store filtered appointments
    allAppointments = doctorAppointments;
    
    // Display appointments (apply filters if any)
    applyFilters();
}

// Display Appointments
function displayAppointments(appointments) {
    console.log('=== Displaying Appointments ===');
    console.log('Number of appointments to display:', appointments.length);
    
    const tbody = document.getElementById('appointments-tbody');
    if (!tbody) {
        console.error('Table body not found!');
        return;
    }
    
    tbody.innerHTML = '';
    
    if (appointments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">لا توجد مواعيد</td></tr>';
        console.log('No appointments to display');
        return;
    }
    
    appointments.forEach((appointment, index) => {
        console.log(`Creating row ${index + 1}:`, appointment);
        const row = createAppointmentRow(appointment);
        tbody.appendChild(row);
    });
    
    console.log('Appointments displayed successfully');
}

// Create Appointment Row (Doctor view - no delete button)
function createAppointmentRow(appointment) {
    const row = document.createElement('tr');
    const appointmentId = appointment.id || appointment.appointment_id || '';
    row.setAttribute('data-id', appointmentId);
    
    // Handle date parsing - API might return date string directly
    let date;
    try {
        date = new Date(appointment.date);
        if (isNaN(date.getTime())) {
            // Try parsing if date is in different format
            date = new Date(appointment.date + 'T00:00:00');
        }
    } catch (e) {
        console.error('Error parsing date:', appointment.date, e);
        date = new Date();
    }
    
    const formattedDate = `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
    const timeStr = appointment.time || '10:00';
    // API might return time in 24h format, check if ampm exists
    const ampm = appointment.ampm || (parseInt(timeStr.split(':')[0]) >= 12 ? 'PM' : 'AM');
    const formattedTime = `${timeStr} ${ampm}`;
    
    const status = appointment.status || 'pending';
    const statusClass = `status-${status}`;
    const statusText = {
        'pending': 'قيد الانتظار',
        'approved': 'موافق عليه',
        'rejected': 'مرفوض',
        'cancelled': 'ملغي'
    }[status] || 'قيد الانتظار';
    
    // Extract patient name - API returns patient as object
    let patientName = 'غير محدد';
    if (appointment.patient) {
        if (typeof appointment.patient === 'object') {
            patientName = appointment.patient.name || appointment.patient.email || appointment.patient.phone || 'غير محدد';
        } else {
            patientName = appointment.patient;
        }
    } else if (appointment.patientName) {
        patientName = appointment.patientName;
    }
    
    // Doctor view: only edit button (no delete)
    row.innerHTML = `
        <td>${patientName}</td>
        <td>${formattedDate}</td>
        <td>${formattedTime}</td>
        <td>${appointment.reason || 'غير محدد'}</td>
        <td><span class="status-badge ${statusClass}">${statusText}</span></td>
        <td>
            <button class="btn-edit" onclick="editAppointment('${appointmentId}')" title="تعديل الحالة">
                <i class="fas fa-edit"></i> تعديل
            </button>
        </td>
    `;
    
    return row;
}

// Open Appointment Modal
function openAppointmentModal(appointmentId = null, currentStatus = 'pending') {
    const modal = document.getElementById('appointment-modal');
    const modalTitle = document.getElementById('modal-title');
    const statusSelect = document.getElementById('status-modal');
    const idField = document.getElementById('appointment-id-modal');
    
    if (!appointmentId) {
        closeModal('appointment-modal');
        return;
    }
    
    // Set appointment ID
    if (idField) {
        idField.value = appointmentId;
    }
    
    // Set modal title
    if (modalTitle) {
        modalTitle.textContent = 'تعديل حالة الموعد';
    }
    
    // Set current status in dropdown without API call
    if (statusSelect) {
        statusSelect.value = currentStatus || 'pending';
    }
    
    // Show modal
    if (modal) {
        modal.classList.add('active');
    }
}

// Close Modal
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
    }
}

// Save Appointment Status
async function saveAppointment() {
    const appointmentId = document.getElementById('appointment-id-modal').value;
    const status = document.getElementById('status-modal').value;
    
    if (!appointmentId) {
        showMessage('رقم الموعد غير موجود', 'error');
        return;
    }
    
    if (!status) {
        showMessage('يرجى اختيار حالة الموعد', 'error');
        return;
    }
    
    try {
        // Update status only
        const appointmentData = { status: status };
        await updateAppointment(appointmentId, appointmentData);
        showMessage('تم تحديث حالة الموعد بنجاح', 'success');
        
        closeModal('appointment-modal');
        // تنظيف كاش المواعيد لإعادة التحميل
        dataCache.clearCache('appointments');
        // تحديث البيانات
        loadAllAppointments();
        loadDashboardStats();
        
    } catch (error) {
        console.error('Error saving appointment status:', error);
        showMessage(error.message || 'حدث خطأ أثناء تحديث حالة الموعد', 'error');
    }
}

// Update Appointment Status Only
async function updateAppointment(id, appointmentData) {
    const statusData = {
        status: appointmentData.status || 'pending'
    };
    
    const url = `${API_BASE_URL}/appointments/${id}/status`;
    console.log('=== Updating Appointment Status ===');
    console.log('Endpoint URL:', url);
    console.log('Method: PUT');
    console.log('Request Body:', statusData);
    
    const response = await fetch(url, {
        method: 'PUT',
        headers: getApiHeaders(),
        body: JSON.stringify(statusData)
    });
    
    console.log('Response Status:', response.status);
    console.log('Response Status Text:', response.statusText);
    
    if (!response.ok) {
        if (response.status === 401) {
            showMessage('انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.', 'error');
            localStorage.clear();
            window.location.href = 'login.html';
            throw new Error('انتهت صلاحية الجلسة');
        }
        const error = await response.json().catch(() => ({ message: `خطأ ${response.status}: ${response.statusText}` }));
        throw new Error(error.message || error.error || 'فشل في تحديث حالة الموعد');
    }
    
    const result = await response.json();
    console.log('Status updated successfully:', result);
    return result;
}

// Edit Appointment (Doctor can only change status)
function editAppointment(id) {
    // Find the appointment row in the table
    const row = document.querySelector(`tr[data-id="${id}"]`);
    if (!row) {
        showMessage('لم يتم العثور على الموعد', 'error');
        return;
    }
    
    // Get current status from the row
    const statusBadge = row.querySelector('.status-badge');
    let currentStatus = 'pending';
    
    if (statusBadge) {
        // Extract status from class name
        const statusClass = statusBadge.className.match(/status-(\w+)/);
        if (statusClass) {
            currentStatus = statusClass[1];
        }
    }
    
    // Open modal with current status without API call
    openAppointmentModal(id, currentStatus);
}

// Apply Filters
function applyFilters() {
    console.log('=== Applying Filters ===');
    console.log('allAppointments length:', allAppointments.length);
    
    if (allAppointments.length === 0) {
        console.log('No appointments to filter, showing empty message');
        const tbody = document.getElementById('appointments-tbody');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center">لا توجد مواعيد</td></tr>';
        }
        return;
    }
    
    const dateFilter = document.getElementById('filter-date');
    const statusFilter = document.getElementById('filter-status');
    
    const dateValue = dateFilter ? dateFilter.value : '';
    const statusValue = statusFilter ? statusFilter.value : '';
    
    console.log('Date filter:', dateValue);
    console.log('Status filter:', statusValue);
    
    // Filter appointments
    let filteredAppointments = allAppointments.filter(appointment => {
        // Filter by date
        if (dateValue) {
            try {
                const appointmentDate = new Date(appointment.date).toISOString().split('T')[0];
                if (appointmentDate !== dateValue) {
                    return false;
                }
            } catch (e) {
                console.error('Error filtering by date:', e);
                return false;
            }
        }
        
        // Filter by status
        if (statusValue) {
            if (appointment.status !== statusValue) {
                return false;
            }
        }
        
        return true;
    });
    
    console.log('Filtered appointments count:', filteredAppointments.length);
    
    // Display filtered appointments
    displayAppointments(filteredAppointments);
    
    // Show message if filters are applied
    const hasFilters = dateValue || statusValue;
    if (hasFilters) {
        showMessage(`تم تطبيق الفلاتر - عرض ${filteredAppointments.length} موعد`, 'success');
    }
}

// Show Message
function showMessage(message, type = 'info') {
    const messageEl = document.createElement('div');
    messageEl.className = `message message-${type}`;
    messageEl.textContent = message;
    messageEl.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        padding: 15px 30px;
        border-radius: 8px;
        color: white;
        font-weight: 600;
        z-index: 10000;
        animation: slideDown 0.3s ease;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
    `;
    
    const colors = {
        success: 'hsl(120, 50%, 40%)',
        error: 'hsl(0, 70%, 50%)',
        warning: 'hsl(45, 100%, 50%)',
        info: 'hsl(220, 75%, 48%)'
    };
    
    messageEl.style.background = colors[type] || colors.info;
    
    document.body.appendChild(messageEl);
    
    setTimeout(() => {
        messageEl.style.animation = 'slideUp 0.3s ease';
        setTimeout(() => {
            if (document.body.contains(messageEl)) {
                document.body.removeChild(messageEl);
            }
        }, 300);
    }, 3000);
}

