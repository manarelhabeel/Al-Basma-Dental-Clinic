// API Configuration
// يمكن تغيير الرابط من هنا أو من خلال متغير البيئة
const API_BASE_URL = window.API_BASE_URL || 'http://127.0.0.1:8000/api'; // الرابط الافتراضي يتطابق مع Postman

// Cache System - تخزين مؤقت لمنع الاستدعاءات المكررة
const dataCache = {
    appointments: null,
    patients: null,
    doctors: null,
    stats: null,
    cacheTime: 30000, // 30 ثانية (يمكن تغييرها)
    lastUpdate: {},
    loading: {
        appointments: false,
        patients: false,
        doctors: false
    },
    
    // تنظيف الكاش القديم
    clearCache(key = null) {
        if (key) {
            this[key] = null;
            this.lastUpdate[key] = null;
        } else {
            this.appointments = null;
            this.patients = null;
            this.doctors = null;
            this.stats = null;
            this.lastUpdate = {};
        }
    },
    
    // التحقق من صلاحية الكاش
    isCacheValid(key) {
        if (!this[key] || !this.lastUpdate[key]) {
            return false;
        }
        const now = Date.now();
        const cacheAge = now - this.lastUpdate[key];
        return cacheAge < this.cacheTime;
    },
    
    // حفظ البيانات في الكاش
    setCache(key, data) {
        this[key] = data;
        this.lastUpdate[key] = Date.now();
    },
    
    // الحصول على البيانات من الكاش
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

// Check if user is logged in
function checkAuth() {
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    const userRole = localStorage.getItem('userRole');
    const currentPage = window.location.pathname;
    
    // Redirect to login if not logged in
    if ((currentPage.includes('admin-dashboard.html') || currentPage.includes('doctor-dashboard.html')) && !isLoggedIn) {
        window.location.href = 'login.html';
        return;
    }
    
    // Redirect admin away from doctor dashboard
    if (currentPage.includes('doctor-dashboard.html') && userRole !== 'doctor') {
        window.location.href = 'admin-dashboard.html';
        return;
    }
    
    // Redirect doctor away from admin dashboard
    if (currentPage.includes('admin-dashboard.html') && userRole === 'doctor') {
        window.location.href = 'doctor-dashboard.html';
        return;
    }
    
    // Redirect to appropriate dashboard based on role after login
    if (currentPage.includes('login.html') && isLoggedIn) {
        if (userRole === 'doctor') {
            window.location.href = 'doctor-dashboard.html';
        } else {
            window.location.href = 'admin-dashboard.html';
        }
    }
}

// Login Function
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    
    // Login form handler
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Dashboard initialization
    if (document.getElementById('dashboard-page')) {
        initDashboard();
    }
    
    // Update profile name
    updateProfileName();
    
    // Setup view-all links (setup after navigation is ready)
    setTimeout(() => {
        const viewAllLinks = document.querySelectorAll('.view-all-link[data-page]');
        viewAllLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.getAttribute('data-page');
                if (page) {
                    // Update active nav item أولاً
                    const navItems = document.querySelectorAll('.nav-item a');
                    navItems.forEach(nav => {
                        nav.parentElement.classList.remove('active');
                        if (nav.getAttribute('data-page') === page) {
                            nav.parentElement.classList.add('active');
                        }
                    });
                    // ثم switch page
                    switchPage(page, true);
                }
            });
        });
    }, 100);
});

// Update Profile Name
function updateProfileName() {
    const userName = localStorage.getItem('userName');
    const phone = localStorage.getItem('phone');
    const role = localStorage.getItem('userRole');
    const profileName = document.getElementById('profile-name');
    
    if (profileName) {
        if (userName) {
            // استخدام اسم المستخدم من API
            profileName.textContent = userName;
        } else if (phone) {
            // استخدام اسم الدور كبديل
        const roleNames = {
            'admin': 'المدير',
            'doctor': 'الطبيب'
        };
        profileName.textContent = roleNames[role] || 'المستخدم';
        }
    }
}

// Handle Login
async function handleLogin(e) {
    e.preventDefault();
    
    const phone = document.getElementById('phone').value;
    const password = document.getElementById('password').value;
    
    try {
        // محاولة تسجيل الدخول عبر API
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ phone, password })
        });
        
        if (response.ok) {
            const data = await response.json();
            // حفظ بيانات المستخدم والتوكن
            localStorage.setItem('isLoggedIn', 'true');
            localStorage.setItem('phone', phone);
            // حفظ بيانات المستخدم من response
            if (data.user) {
                localStorage.setItem('userRole', data.user.role || 'admin');
                localStorage.setItem('userId', data.user.id || '');
                localStorage.setItem('userName', data.user.name || '');
            } else {
            localStorage.setItem('userRole', data.role || 'admin');
            }
            // حفظ التوكن - API يرجع token مباشرة
            if (data.token) {
                localStorage.setItem('token', data.token);
                console.log('Token saved to localStorage:', data.token.substring(0, 20) + '...');
            } else {
                console.error('No token received from API');
                showMessage('لم يتم استلام التوكن من الخادم', 'error');
                return;
            }
            
            // Redirect based on role
            const role = data.user?.role || data.role || 'admin';
            if (role === 'doctor') {
                window.location.href = 'doctor-dashboard.html';
            } else {
                window.location.href = 'admin-dashboard.html';
            }
        } else {
            // في حالة فشل API، نستخدم الحسابات الجاهزة
            const errorData = await response.json().catch(() => ({}));
            console.error('Login failed:', errorData);
            handleLocalLogin(phone, password);
        }
    } catch (error) {
        // في حالة عدم توفر API، نستخدم الحسابات الجاهزة
        console.log('API not available, using local authentication:', error);
        handleLocalLogin(phone, password);
    }
}

// Handle Local Login (Ready Accounts - Seeder)
function handleLocalLogin(phone, password) {
    // الحسابات الجاهزة (Seeder)
    const readyAccounts = {
        '1111': { password: 'password', role: 'admin', token: 'mock-admin-token-1111' },  // الأدمن
        '2222': { password: 'password', role: 'doctor', token: 'mock-doctor-token-2222' }   // الطبيب
    };
    
    if (readyAccounts[phone] && readyAccounts[phone].password === password) {
        // حفظ بيانات المستخدم والتوكن الوهمي
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('phone', phone);
        const role = readyAccounts[phone].role;
        localStorage.setItem('userRole', role);
        // حفظ التوكن الوهمي
        localStorage.setItem('token', readyAccounts[phone].token);
        console.log('Mock token saved to localStorage for:', phone);
        
        // Redirect based on role
        if (role === 'doctor') {
            window.location.href = 'doctor-dashboard.html';
        } else {
            window.location.href = 'admin-dashboard.html';
        }
    } else {
        showMessage('رقم الهاتف أو كلمة المرور غير صحيحة', 'error');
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

// Initialize Dashboard
function initDashboard() {
    setupSidebar();
    setupNavigation();
}

// Setup Navigation
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item a');
    
    // Handle initial page load - check hash first, then default to dashboard
    const initialHash = window.location.hash.replace('#', '');
    const initialPage = initialHash || 'dashboard';
    
    // إخفاء جميع الصفحات أولاً (بما في ذلك أي صفحة نشطة افتراضياً في HTML)
    const allPages = document.querySelectorAll('.page-content');
    allPages.forEach(page => page.classList.remove('active'));
    
    // Set initial active page مباشرة بدون تأخير
    const targetPage = document.getElementById(`${initialPage}-page`);
    if (targetPage) {
        targetPage.classList.add('active');
        currentPageId = initialPage;
        
        // Update page title
        const pageTitle = document.getElementById('page-title');
        const titles = {
            'dashboard': 'لوحة التحكم',
            'appointments': 'المواعيد',
            'patients': 'المرضى',
            'doctors': 'الأطباء'
        };
        if (pageTitle) {
            pageTitle.textContent = titles[initialPage] || 'لوحة التحكم';
        }
        
        // Load page data
        loadPageData(initialPage);
    }
    
    // Update active nav item based on initial page
    navItems.forEach(nav => {
        nav.parentElement.classList.remove('active');
        if (nav.getAttribute('data-page') === initialPage) {
            nav.parentElement.classList.add('active');
        }
    });
    
    // Setup click handlers for navigation items
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.getAttribute('data-page');
            if (!page) return;
            
            // Update active nav item أولاً (قبل switchPage)
            navItems.forEach(nav => nav.parentElement.classList.remove('active'));
            item.parentElement.classList.add('active');
            
            // ثم switch page
            switchPage(page, true); // true = update URL
        });
    });
    
    // Handle browser back/forward buttons
    window.addEventListener('popstate', (e) => {
        const page = e.state?.page || window.location.hash.replace('#', '') || 'dashboard';
        switchPage(page, false); // false = URL already updated by browser
        
        // Update active nav item
        navItems.forEach(nav => {
            nav.parentElement.classList.remove('active');
            if (nav.getAttribute('data-page') === page) {
                nav.parentElement.classList.add('active');
            }
        });
    });
}

// Switch Page - مع منع التحميل المكرر
let currentPageId = null; // null initially to allow first load

function switchPage(pageId, updateURL = true) {
    // إذا كانت نفس الصفحة، لا تفعل شيء
    if (currentPageId === pageId) {
        return;
    }
    
    currentPageId = pageId;
    
    // Hide all pages - استخدام synchronous operation
    const pages = document.querySelectorAll('.page-content');
    const targetPage = document.getElementById(`${pageId}-page`);
    
    // إخفاء جميع الصفحات وإظهار الصفحة المطلوبة في نفس الوقت
    pages.forEach(page => {
        if (page === targetPage) {
            page.classList.add('active');
        } else {
            page.classList.remove('active');
        }
    });
    
    if (targetPage) {
        // Update page title
        const pageTitle = document.getElementById('page-title');
        const titles = {
            'dashboard': 'لوحة التحكم',
            'appointments': 'المواعيد',
            'patients': 'المرضى',
            'doctors': 'الأطباء'
        };
        if (pageTitle) {
            pageTitle.textContent = titles[pageId] || 'لوحة التحكم';
        }
        
        // Update URL hash only if requested (not on initial load or browser navigation)
        if (updateURL && pageId) {
            window.history.pushState({ page: pageId }, '', `#${pageId}`);
        }
        
        // Load page data
        loadPageData(pageId);
    }
}

// Load Page Data - مع التحقق من الكاش
function loadPageData(pageId) {
    switch(pageId) {
        case 'dashboard':
            // تحميل الإحصائيات (يستخدم appointments من الكاش)
            loadDashboardStats();
            break;
        case 'appointments':
            loadAllAppointments();
            break;
        case 'patients':
            loadPatients();
            break;
        case 'doctors':
            loadDoctors();
            break;
    }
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

// Load Dashboard Statistics - مع استخدام الكاش
async function loadDashboardStats() {
    // التحقق من الكاش أولاً
    let appointments = dataCache.getCache('appointments');
    
    // إذا كان في الكاش، استخدمه مباشرة
    if (appointments) {
        updateDashboardStats(appointments);
        return;
    }
    
    // منع الاستدعاءات المتزامنة
    if (dataCache.loading.appointments) {
        // انتظر حتى ينتهي الاستدعاء الحالي
        let waitCount = 0;
        while (dataCache.loading.appointments && waitCount < 50) {
            await new Promise(resolve => setTimeout(resolve, 100));
            waitCount++;
            appointments = dataCache.getCache('appointments');
            if (appointments) {
                updateDashboardStats(appointments);
                return;
            }
        }
    }
    
    if (!appointments) {
        dataCache.loading.appointments = true;
        try {
            const response = await fetch(`${API_BASE_URL}/appointments`, {
                method: 'GET',
                headers: getApiHeaders(false)
            });
            
            if (!response.ok) {
                if (response.status === 401) {
                    showMessage('انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.', 'error');
                    localStorage.clear();
                    window.location.href = 'login.html';
                    dataCache.loading.appointments = false;
                    return;
                }
                throw new Error(`خطأ ${response.status}: ${response.statusText}`);
            }
            
            appointments = await response.json();
            // حفظ في الكاش
            dataCache.setCache('appointments', appointments);
            
        } catch (error) {
            console.error('Error loading stats:', error);
            // Use mock data
            appointments = getMockAppointments();
        } finally {
            dataCache.loading.appointments = false;
        }
    }
    
    updateDashboardStats(appointments);
}

// Update Dashboard Statistics (extracted for reuse)
function updateDashboardStats(appointments) {
    
    const total = appointments.length;
    const approved = appointments.filter(a => a.status === 'approved').length;
    const pending = appointments.filter(a => a.status === 'pending').length;
    
    // Update stats
    const totalEl = document.getElementById('total-appointments');
    const confirmedEl = document.getElementById('confirmed-appointments');
    const pendingEl = document.getElementById('pending-appointments');
    const totalPatientsEl = document.getElementById('total-patients');
    
    if (totalEl) totalEl.textContent = total;
    if (confirmedEl) confirmedEl.textContent = approved;
    if (pendingEl) pendingEl.textContent = pending;
    
    // Update badge
    const badge = document.getElementById('appointments-badge');
    if (badge) {
        badge.textContent = pending;
    }
    
    // Load patients count (if you have patients API)
    // For now, we'll use a mock value
    if (totalPatientsEl) totalPatientsEl.textContent = appointments.length * 2;
    
    // تحميل مواعيد اليوم والنشاط الأخير بعد تحميل البيانات
    loadTodayAppointments(appointments);
    loadRecentActivity(appointments);
}

// Load Today's Appointments - باستخدام البيانات المحفوظة
function loadTodayAppointments(appointments = null) {
    if (!appointments) {
        appointments = dataCache.getCache('appointments') || getMockAppointments();
    }
    
    const today = new Date().toISOString().split('T')[0];
    const todayAppointments = appointments.filter(apt => {
        const aptDate = new Date(apt.date).toISOString().split('T')[0];
        return aptDate === today;
    });
    
    displayTodayAppointments(todayAppointments.slice(0, 5));
}

// Display Today's Appointments
function displayTodayAppointments(appointments) {
    const tbody = document.getElementById('today-appointments-tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (appointments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">لا توجد مواعيد اليوم</td></tr>';
        return;
    }
    
    appointments.forEach(appointment => {
        const row = createAppointmentRow(appointment, true);
        tbody.appendChild(row);
    });
}

// Load Recent Activity - باستخدام البيانات المحفوظة
function loadRecentActivity(appointments = null) {
    if (!appointments) {
        appointments = dataCache.getCache('appointments') || [];
    }
    
    // Sort by created_at (newest first) and take the last 5
    const sortedAppointments = appointments
        .sort((a, b) => {
            const dateA = new Date(a.created_at || a.updated_at || a.date);
            const dateB = new Date(b.created_at || b.updated_at || b.date);
            return dateB - dateA;
        })
        .slice(0, 5);
    
    displayRecentActivity(sortedAppointments);
}

// Display Recent Activity
function displayRecentActivity(appointments) {
    const activityList = document.getElementById('activity-list');
    if (!activityList) return;
    
    activityList.innerHTML = '';
    
    if (appointments.length === 0) {
        activityList.innerHTML = '<div class="text-center" style="padding: 20px;"><p>لا توجد نشاطات حديثة</p></div>';
        return;
    }
    
    appointments.forEach(appointment => {
        const activityItem = createActivityItem(appointment);
        activityList.appendChild(activityItem);
    });
}

// Create Activity Item
function createActivityItem(appointment) {
    const item = document.createElement('div');
    item.className = 'activity-item';
    
    // Extract patient name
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
    
    // Determine activity type and icon based on status
    let activityText = '';
    let iconClass = '';
    let iconBgColor = '';
    
    const status = appointment.status || 'pending';
    const createdDate = new Date(appointment.created_at || appointment.date);
    const updatedDate = new Date(appointment.updated_at || appointment.date);
    const now = new Date();
    
    // Check if appointment was recently created or updated
    const isNew = updatedDate.getTime() - createdDate.getTime() < 60000; // Less than 1 minute difference
    
    if (isNew && status === 'pending') {
        activityText = 'موعد جديد';
        iconClass = 'fas fa-calendar-plus';
        iconBgColor = 'hsl(22, 75%, 48%)';
    } else if (status === 'approved') {
        activityText = 'موعد موافق عليه';
        iconClass = 'fas fa-check-circle';
        iconBgColor = 'hsl(120, 50%, 40%)';
    } else if (status === 'rejected') {
        activityText = 'موعد مرفوض';
        iconClass = 'fas fa-times-circle';
        iconBgColor = 'hsl(0, 70%, 50%)';
    } else if (status === 'cancelled') {
        activityText = 'موعد ملغي';
        iconClass = 'fas fa-ban';
        iconBgColor = 'hsl(0, 0%, 50%)';
    } else {
        activityText = 'تحديث موعد';
        iconClass = 'fas fa-edit';
        iconBgColor = 'hsl(45, 100%, 50%)';
    }
    
    // Calculate time ago
    const timeAgo = getTimeAgo(updatedDate);
    
    item.innerHTML = `
        <div class="activity-icon" style="background: ${iconBgColor};">
            <i class="${iconClass}"></i>
        </div>
        <div class="activity-content">
            <p><strong>${activityText}</strong> - ${patientName}</p>
            <span class="activity-time">${timeAgo}</span>
        </div>
    `;
    
    return item;
}

// Get Time Ago (Arabic)
function getTimeAgo(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) {
        return 'الآن';
    } else if (diffMins < 60) {
        return `منذ ${diffMins} ${diffMins === 1 ? 'دقيقة' : 'دقائق'}`;
    } else if (diffHours < 24) {
        return `منذ ${diffHours} ${diffHours === 1 ? 'ساعة' : 'ساعات'}`;
    } else if (diffDays < 7) {
        return `منذ ${diffDays} ${diffDays === 1 ? 'يوم' : 'أيام'}`;
    } else {
        return date.toLocaleDateString('ar-EG');
    }
}

// Store all appointments for filtering
let allAppointments = [];

// Load All Appointments - مع استخدام الكاش
async function loadAllAppointments() {
    // التحقق من الكاش أولاً
    let appointments = dataCache.getCache('appointments');
    
    // إذا كان في الكاش، استخدمه مباشرة
    if (appointments) {
        displayAllAppointments(appointments);
        return;
    }
    
    // منع الاستدعاءات المتزامنة
    if (dataCache.loading.appointments) {
        // انتظر حتى ينتهي الاستدعاء الحالي
        let waitCount = 0;
        while (dataCache.loading.appointments && waitCount < 50) {
            await new Promise(resolve => setTimeout(resolve, 100));
            waitCount++;
            appointments = dataCache.getCache('appointments');
            if (appointments) {
                displayAllAppointments(appointments);
                return;
            }
        }
    }
    
    if (!appointments) {
        dataCache.loading.appointments = true;
        try {
            const response = await fetch(`${API_BASE_URL}/appointments`, {
                method: 'GET',
                headers: getApiHeaders(false)
            });
            
            if (!response.ok) {
                if (response.status === 401) {
                    showMessage('انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.', 'error');
                    localStorage.clear();
                    window.location.href = 'login.html';
                    dataCache.loading.appointments = false;
                    return;
                }
                const errorData = await response.json().catch(() => ({ message: `خطأ ${response.status}: ${response.statusText}` }));
                throw new Error(errorData.message || errorData.error || 'حدث خطأ أثناء تحميل المواعيد');
            }
            
            appointments = await response.json();
            // حفظ في الكاش
            dataCache.setCache('appointments', appointments);
            
        } catch (error) {
            console.error('Error loading appointments:', error);
            appointments = getMockAppointments();
            showMessage(error.message || 'لا يمكن الاتصال بالخادم. يتم عرض بيانات تجريبية.', 'warning');
        } finally {
            dataCache.loading.appointments = false;
        }
    }
    
    displayAllAppointments(appointments);
}

// Display All Appointments (extracted for reuse)
function displayAllAppointments(appointments) {
    
    // Store all appointments for filtering
    allAppointments = appointments;
    
    // Update doctor filter dropdown with actual doctors from API
    updateDoctorFilter(appointments);
    
    // Display appointments (apply filters if any)
    applyFilters();
}

// Update Doctor Filter Dropdown
function updateDoctorFilter(appointments) {
    const doctorSelect = document.getElementById('filter-doctor');
    if (!doctorSelect) return;
    
    // Get unique doctors from appointments
    const doctors = new Set();
    appointments.forEach(apt => {
        if (apt.doctor) {
            if (typeof apt.doctor === 'object') {
                const doctorName = apt.doctor.name || apt.doctor.email || '';
                if (doctorName) doctors.add(doctorName);
            } else {
                doctors.add(apt.doctor);
            }
        }
    });
    
    // Save current selection
    const currentValue = doctorSelect.value;
    
    // Clear existing options except "All"
    doctorSelect.innerHTML = '<option value="">جميع الأطباء</option>';
    
    // Add doctors from API
    doctors.forEach(doctorName => {
        if (doctorName) {
            const option = document.createElement('option');
            option.value = doctorName;
            option.textContent = doctorName;
            doctorSelect.appendChild(option);
        }
    });
    
    // Restore selection if still valid
    if (currentValue && Array.from(doctorSelect.options).some(opt => opt.value === currentValue)) {
        doctorSelect.value = currentValue;
    }
}

// Display Appointments
function displayAppointments(appointments) {
    const tbody = document.getElementById('appointments-tbody');
    if (!tbody) return;
    
    // Clear and show data immediately (no loading message if data exists)
    if (appointments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">لا توجد مواعيد</td></tr>';
        return;
    }
    
    tbody.innerHTML = '';
    
    appointments.forEach(appointment => {
        const row = createAppointmentRow(appointment, false);
        tbody.appendChild(row);
    });
}

// Create Appointment Row
function createAppointmentRow(appointment, isCompact = false) {
    const row = document.createElement('tr');
    row.setAttribute('data-id', appointment.id);
    
    const date = new Date(appointment.date);
    const formattedDate = `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
    const timeStr = appointment.time || '10:00';
    const ampm = appointment.ampm || 'AM';
    const formattedTime = `${timeStr} ${ampm}`;
    
    const status = appointment.status || 'pending';
    const statusClass = `status-${status}`;
    const statusText = {
        'pending': 'قيد الانتظار',
        'approved': 'موافق عليه',
        'rejected': 'مرفوض',
        'cancelled': 'ملغي'
    }[status] || 'قيد الانتظار';
    
    // Extract patient name - handle both object and string cases
    let patientName = 'غير محدد';
    if (appointment.patient) {
        // If patient is an object (API response)
        patientName = appointment.patient.name || appointment.patient.email || appointment.patient.phone || 'غير محدد';
    } else if (appointment.patientName) {
        // If patientName is a string (legacy format)
        patientName = appointment.patientName;
    }
    
    // Extract doctor name - handle both object and string cases
    let doctorName = 'غير محدد';
    if (appointment.doctor) {
        // If doctor is an object (API response)
        if (typeof appointment.doctor === 'object') {
            doctorName = appointment.doctor.name || appointment.doctor.email || appointment.doctor.phone || 'غير محدد';
        } else {
            // If doctor is a string
            doctorName = appointment.doctor;
        }
    }
    
    if (isCompact) {
        row.innerHTML = `
            <td>${patientName}</td>
            <td>${doctorName}</td>
            <td>${formattedTime}</td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td>
                <button class="btn-edit" onclick="editAppointment('${appointment.id}')">
                    <i class="fas fa-edit"></i>
                </button>
            </td>
        `;
    } else {
        row.innerHTML = `
            <td>${patientName}</td>
            <td>${doctorName}</td>
            <td>${formattedDate}</td>
            <td>${formattedTime}</td>
            <td>${appointment.reason || 'غير محدد'}</td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td>
                <button class="btn-edit" onclick="editAppointment('${appointment.id}')">
                    <i class="fas fa-edit"></i> تعديل
                </button>
                <button class="btn-delete" onclick="deleteAppointment('${appointment.id}')">
                    <i class="fas fa-trash"></i> حذف
                </button>
            </td>
        `;
    }
    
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
    modalTitle.textContent = 'تعديل حالة الموعد';
    
    // Set current status in dropdown without API call
    if (statusSelect) {
        statusSelect.value = currentStatus || 'pending';
    }
    
    // Open modal
    modal.classList.add('active');
}

// Load Appointment Status Only
async function loadAppointmentStatus(id) {
    try {
        console.log('Loading appointment status for ID:', id);
        
        const response = await fetch(`${API_BASE_URL}/appointments/${id}`, {
            method: 'GET',
            headers: getApiHeaders(false)
        });
        
        console.log('Response status:', response.status);
        
        if (!response.ok) {
            if (response.status === 401) {
                showMessage('انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.', 'error');
                localStorage.clear();
                window.location.href = 'login.html';
                throw new Error('انتهت صلاحية الجلسة');
            }
            
            const errorData = await response.json().catch(() => ({ 
                message: `خطأ ${response.status}: ${response.statusText}` 
            }));
            throw new Error(errorData.message || errorData.error || 'فشل في تحميل حالة الموعد');
        }
        
        const appointment = await response.json();
        console.log('Appointment data received:', appointment);
        
        // Get elements
        const idField = document.getElementById('appointment-id-modal');
        const statusSelect = document.getElementById('status-modal');
        
        if (!idField || !statusSelect) {
            throw new Error('عناصر النموذج غير موجودة');
        }
        
        // Set appointment ID
        idField.value = appointment.id || id;
        console.log('Set appointment ID:', idField.value);
        
        // Set status - make sure the option exists first
        const statusValue = appointment.status || 'pending';
        console.log('Setting status to:', statusValue);
        
        // Check if the status value exists in options, if not add it
        const existingOption = Array.from(statusSelect.options).find(opt => opt.value === statusValue);
        if (!existingOption) {
            // Add the option if it doesn't exist
            const option = document.createElement('option');
            option.value = statusValue;
            option.textContent = statusValue === 'pending' ? 'قيد الانتظار' : 
                                 statusValue === 'approved' ? 'موافق عليه' : 
                                 statusValue === 'rejected' ? 'مرفوض' : 
                                 statusValue === 'cancelled' ? 'ملغي' : statusValue;
            statusSelect.appendChild(option);
        }
        
        // Set the selected value
        statusSelect.value = statusValue;
        console.log('Status set successfully:', statusSelect.value);
        
        return appointment;
        
    } catch (error) {
        console.error('Error loading appointment status:', error);
        showMessage(error.message || 'فشل في تحميل حالة الموعد', 'error');
        throw error; // Re-throw to handle in openAppointmentModal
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
        const currentPage = document.querySelector('.page-content.active');
        if (currentPage) {
            const pageId = currentPage.id.replace('-page', '');
            loadPageData(pageId);
        }
        
    } catch (error) {
        console.error('Error saving appointment status:', error);
        showMessage(error.message || 'حدث خطأ أثناء تحديث حالة الموعد', 'error');
    }
}

// Create Appointment
async function createAppointment(appointmentData) {
    try {
    const response = await fetch(`${API_BASE_URL}/appointments`, {
        method: 'POST',
            headers: getApiHeaders(),
        body: JSON.stringify(appointmentData)
    });
    
    if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData.message || errorData.error || 'فشل في إنشاء الموعد';
            throw new Error(errorMessage);
    }
    
        const result = await response.json();
        console.log('Appointment created successfully:', result);
        return result;
        
    } catch (error) {
        console.error('Error creating appointment:', error);
        throw error;
    }
}

// Update Appointment Status Only - uses /status endpoint
async function updateAppointment(id, appointmentData) {
    // Only send status to /status endpoint (NOT the general update endpoint)
    const statusData = {
        status: appointmentData.status || 'pending'
    };
    
    // Use /status endpoint specifically for status updates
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

// Edit Appointment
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
        // Extract status from class name (status-pending, status-approved, status-rejected, status-cancelled)
        const statusClass = statusBadge.className.match(/status-(\w+)/);
        if (statusClass) {
            currentStatus = statusClass[1];
        }
    }
    
    // Open modal with current status without API call
    openAppointmentModal(id, currentStatus);
}

// Delete Appointment - Open confirmation modal
function deleteAppointment(id) {
    if (!id) {
        showMessage('رقم الموعد غير موجود', 'error');
        return;
    }
    
    // Set the appointment ID in hidden field
    document.getElementById('delete-appointment-id').value = id;
    
    // Open delete confirmation modal
    const modal = document.getElementById('delete-appointment-modal');
    if (modal) {
        modal.classList.add('active');
    }
}

// Confirm Delete Appointment - Actually delete it
async function confirmDeleteAppointment() {
    const appointmentId = document.getElementById('delete-appointment-id').value;
    
    if (!appointmentId) {
        showMessage('رقم الموعد غير موجود', 'error');
        closeModal('delete-appointment-modal');
        return;
    }
    
    // Disable delete button during request
    const deleteBtn = document.querySelector('#delete-appointment-modal .btn-delete');
    const originalText = deleteBtn ? deleteBtn.innerHTML : '';
    if (deleteBtn) {
        deleteBtn.disabled = true;
        deleteBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحذف...';
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/appointments/${appointmentId}`, {
            method: 'DELETE',
            headers: getApiHeaders(false)
        });
        
        if (!response.ok) {
            if (response.status === 401) {
                showMessage('انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.', 'error');
                localStorage.clear();
                window.location.href = 'login.html';
                return;
            }
            const errorData = await response.json().catch(() => ({ 
                message: `خطأ ${response.status}: ${response.statusText}` 
            }));
            throw new Error(errorData.message || errorData.error || 'فشل في حذف الموعد');
        }
        
        showMessage('تم حذف الموعد بنجاح', 'success');
        closeModal('delete-appointment-modal');
        
        // تنظيف كاش المواعيد لإعادة التحميل
        dataCache.clearCache('appointments');
        // تحديث البيانات
        const currentPage = document.querySelector('.page-content.active');
        if (currentPage) {
            const pageId = currentPage.id.replace('-page', '');
            loadPageData(pageId);
        }
        
    } catch (error) {
        console.error('Error deleting appointment:', error);
        showMessage(error.message || 'حدث خطأ أثناء حذف الموعد', 'error');
    } finally {
        // Restore delete button
        if (deleteBtn) {
            deleteBtn.disabled = false;
            deleteBtn.innerHTML = originalText;
        }
    }
}

// Apply Filters
function applyFilters() {
    if (allAppointments.length === 0) {
        return;
    }
    
    const dateFilter = document.getElementById('filter-date').value;
    const doctorFilter = document.getElementById('filter-doctor').value;
    const statusFilter = document.getElementById('filter-status').value;
    
    // Filter appointments
    let filteredAppointments = allAppointments.filter(appointment => {
        // Filter by date
        if (dateFilter) {
            const appointmentDate = new Date(appointment.date).toISOString().split('T')[0];
            if (appointmentDate !== dateFilter) {
                return false;
            }
        }
        
        // Filter by doctor
        if (doctorFilter) {
            let doctorName = '';
            if (appointment.doctor) {
                if (typeof appointment.doctor === 'object') {
                    doctorName = appointment.doctor.name || appointment.doctor.email || '';
                } else {
                    doctorName = appointment.doctor;
                }
            }
            if (doctorName !== doctorFilter) {
                return false;
            }
        }
        
        // Filter by status
        if (statusFilter) {
            if (appointment.status !== statusFilter) {
                return false;
            }
        }
        
        return true;
    });
    
    // Display filtered appointments
    displayAppointments(filteredAppointments);
    
    // Show message if filters are applied
    const hasFilters = dateFilter || doctorFilter || statusFilter;
    if (hasFilters) {
        showMessage(`تم تطبيق الفلاتر - عرض ${filteredAppointments.length} موعد`, 'success');
    }
}

// Load Patients - مع استخدام الكاش
async function loadPatients() {
    const tbody = document.getElementById('patients-tbody');
    if (!tbody) return;
    
    // التحقق من الكاش أولاً
    let patients = dataCache.getCache('patients');
    
    // إذا كان في الكاش، استخدمه مباشرة
    if (patients) {
        displayPatients(patients);
        return;
    }
    
    // منع الاستدعاءات المتزامنة
    if (dataCache.loading.patients) {
        return; // انتظر الاستدعاء الحالي
    }
    
    dataCache.loading.patients = true;
    try {
        const response = await fetch(`${API_BASE_URL}/patients`, {
            method: 'GET',
            headers: getApiHeaders(false)
        });
        
        if (!response.ok) {
            throw new Error('فشل في تحميل المرضى');
        }
        
        patients = await response.json();
        // حفظ في الكاش
        dataCache.setCache('patients', patients);
        displayPatients(patients);
        
    } catch (error) {
        console.error('Error loading patients:', error);
        tbody.innerHTML = '<tr><td colspan="4" class="text-center">حدث خطأ أثناء تحميل المرضى</td></tr>';
        showMessage('حدث خطأ أثناء تحميل المرضى', 'error');
    } finally {
        dataCache.loading.patients = false;
    }
}

// Display Patients
function displayPatients(patients) {
    const tbody = document.getElementById('patients-tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (patients.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center">لا توجد مرضى</td></tr>';
        return;
    }
    
    patients.forEach(patient => {
        const row = document.createElement('tr');
        row.setAttribute('data-id', patient.id);
        
        // حساب عدد المواعيد (يمكن إضافته لاحقاً من API)
        const appointmentsCount = 0; // سيتم تحديثه لاحقاً
        
        row.innerHTML = `
            <td>${patient.name || 'غير محدد'}</td>
            <td>${patient.phone || 'غير محدد'}</td>
            <td>${patient.email || 'غير محدد'}</td>
            <td>${appointmentsCount}</td>
        `;
        
        tbody.appendChild(row);
    });
}


// Load Doctors - مع استخدام الكاش
async function loadDoctors() {
    const tbody = document.getElementById('doctors-tbody');
    if (!tbody) return;
    
    // التحقق من الكاش أولاً
    let doctors = dataCache.getCache('doctors');
    
    // إذا كان في الكاش، استخدمه مباشرة
    if (doctors) {
        displayDoctors(doctors);
        return;
    }
    
    // منع الاستدعاءات المتزامنة
    if (dataCache.loading.doctors) {
        return; // انتظر الاستدعاء الحالي
    }
    
    dataCache.loading.doctors = true;
    try {
        const response = await fetch(`${API_BASE_URL}/doctors`, {
            method: 'GET',
            headers: getApiHeaders(false)
        });
        
        if (!response.ok) {
            throw new Error('فشل في تحميل الأطباء');
        }
        
        doctors = await response.json();
        // حفظ في الكاش
        dataCache.setCache('doctors', doctors);
        displayDoctors(doctors);
        
    } catch (error) {
        console.error('Error loading doctors:', error);
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">حدث خطأ أثناء تحميل الأطباء</td></tr>';
        showMessage('حدث خطأ أثناء تحميل الأطباء', 'error');
    } finally {
        dataCache.loading.doctors = false;
    }
}

// Display Doctors
function displayDoctors(doctors) {
    const tbody = document.getElementById('doctors-tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (doctors.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">لا توجد أطباء</td></tr>';
        return;
    }
    
    doctors.forEach(doctor => {
        const row = document.createElement('tr');
        row.setAttribute('data-id', doctor.id);
        
        // حساب عدد المواعيد (يمكن إضافته لاحقاً من API)
        const appointmentsCount = 0; // سيتم تحديثه لاحقاً
        
        // Extract specialty - handle both object and string cases
        let specialty = 'طبيب أسنان';
        if (doctor.role) {
            if (doctor.role === 'doctor') {
                specialty = 'طبيب أسنان';
            } else if (typeof doctor.role === 'string') {
                specialty = doctor.role;
            }
        }
        
        row.innerHTML = `
            <td>${doctor.name || 'غير محدد'}</td>
            <td>${doctor.email || 'غير محدد'}</td>
            <td>${specialty}</td>
            <td>${doctor.phone || 'غير محدد'}</td>
            <td>${appointmentsCount}</td>
            <td><span class="status-badge status-confirmed">نشط</span></td>
        `;
        
        tbody.appendChild(row);
    });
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

// Mock Data
function getMockAppointments() {
    return [
        {
            id: '1',
            patientName: 'أحمد سالم',
            doctor: 'د. علي',
            date: new Date().toISOString(),
            time: '10:00',
            ampm: 'AM',
            reason: 'علاج الجذور',
            status: 'pending'
        },
        {
            id: '2',
            patientName: 'فاطمة أحمد',
            doctor: 'د. خالد',
            date: new Date().toISOString(),
            time: '02:30',
            ampm: 'PM',
            reason: 'تنظيف الأسنان',
            status: 'approved'
        },
        {
            id: '3',
            patientName: 'محمد علي',
            doctor: 'د. أحمد',
            date: new Date().toISOString(),
            time: '11:00',
            ampm: 'AM',
            reason: 'فحص دوري',
            status: 'pending'
        }
    ];
}

// Add CSS for message animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideDown {
        from {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
        }
        to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
    }
    
    @keyframes slideUp {
        from {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
        to {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
        }
    }
`;
document.head.appendChild(style);

// Close modal when clicking outside
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.remove('active');
    }
});

