// API Configuration
// يمكن تغيير الرابط من هنا أو من خلال متغير البيئة
const API_BASE_URL = window.API_BASE_URL || 'http://127.0.0.1:8000/api'; // الرابط الافتراضي يتطابق مع Postman

// DOM Elements
const appointmentForm = document.getElementById('appointment-form');
const appointmentsTbody = document.getElementById('appointments-tbody');
const submitBtn = document.getElementById('submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadAppointments();
    setupFormHandlers();
});

// Setup Form Handlers
function setupFormHandlers() {
    appointmentForm.addEventListener('submit', handleFormSubmit);
    
    // Set today as minimum date
    const dateInput = document.getElementById('date');
    const today = new Date().toISOString().split('T')[0];
    dateInput.setAttribute('min', today);
}

// Handle Form Submit
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(appointmentForm);
    const appointmentId = document.getElementById('appointment-id').value;
    
    const appointmentData = {
        patientName: formData.get('patientName'),
        doctor: formData.get('doctor'),
        date: formData.get('date'),
        time: formData.get('time'),
        ampm: formData.get('ampm'),
        reason: formData.get('reason')
    };
    
    try {
        if (appointmentId) {
            // Update existing appointment
            await updateAppointment(appointmentId, appointmentData);
            showMessage('تم تحديث الموعد بنجاح', 'success');
        } else {
            // Create new appointment
            await createAppointment(appointmentData);
            showMessage('تم إنشاء الموعد بنجاح', 'success');
        }
        
        appointmentForm.reset();
        document.getElementById('appointment-id').value = '';
        submitBtn.textContent = 'جدولة الموعد';
        cancelEditBtn.style.display = 'none';
        loadAppointments();
    } catch (error) {
        console.error('Error:', error);
        showMessage('حدث خطأ أثناء حفظ الموعد', 'error');
    }
}

// API Functions

// Get All Appointments
async function loadAppointments() {
    try {
        const response = await fetch(`${API_BASE_URL}/appointments`);
        
        if (!response.ok) {
            throw new Error('فشل في تحميل المواعيد');
        }
        
        const appointments = await response.json();
        displayAppointments(appointments);
    } catch (error) {
        console.error('Error loading appointments:', error);
        // عرض بيانات تجريبية في حالة فشل الاتصال
        displayAppointments(getMockAppointments());
        showMessage('لا يمكن الاتصال بالخادم. يتم عرض بيانات تجريبية.', 'warning');
    }
}

// Create Appointment
async function createAppointment(appointmentData) {
    const response = await fetch(`${API_BASE_URL}/appointments`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            ...appointmentData,
            status: 'pending'
        })
    });
    
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'فشل في إنشاء الموعد');
    }
    
    return await response.json();
}

// Update Appointment
async function updateAppointment(id, appointmentData) {
    const response = await fetch(`${API_BASE_URL}/appointments/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(appointmentData)
    });
    
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'فشل في تحديث الموعد');
    }
    
    return await response.json();
}

// Delete Appointment
async function deleteAppointment(id) {
    if (!confirm('هل أنت متأكد من حذف هذا الموعد؟')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/appointments/${id}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            throw new Error('فشل في حذف الموعد');
        }
        
        showMessage('تم حذف الموعد بنجاح', 'success');
        loadAppointments();
    } catch (error) {
        console.error('Error deleting appointment:', error);
        showMessage('حدث خطأ أثناء حذف الموعد', 'error');
    }
}

// Edit Appointment
function editAppointment(id) {
    // في التطبيق الحقيقي، ستحتاج لجلب بيانات الموعد من API
    // هنا نستخدم البيانات المعروضة في الجدول
    const row = document.querySelector(`tr[data-id="${id}"]`);
    if (!row) return;
    
    const cells = row.querySelectorAll('td');
    
    document.getElementById('patient-name').value = cells[0].textContent.trim();
    document.getElementById('doctor').value = cells[1].textContent.trim();
    
    // تحويل التاريخ من صيغة عرض إلى صيغة input
    const dateStr = cells[2].textContent.trim();
    const [day, month, year] = dateStr.split('/');
    document.getElementById('date').value = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    
    // تحويل الوقت
    const timeStr = cells[3].textContent.trim();
    const [time, ampm] = timeStr.split(' ');
    const [hours, minutes] = time.split(':');
    let hour24 = parseInt(hours);
    if (ampm === 'PM' && hour24 !== 12) hour24 += 12;
    if (ampm === 'AM' && hour24 === 12) hour24 = 0;
    document.getElementById('time').value = `${hour24.toString().padStart(2, '0')}:${minutes}`;
    document.getElementById('ampm').value = ampm;
    
    document.getElementById('reason').value = cells[4].textContent.trim();
    document.getElementById('appointment-id').value = id;
    
    submitBtn.textContent = 'تحديث الموعد';
    cancelEditBtn.style.display = 'inline-block';
    
    // التمرير إلى النموذج
    document.getElementById('appointment-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Cancel Edit
function cancelEdit() {
    appointmentForm.reset();
    document.getElementById('appointment-id').value = '';
    submitBtn.textContent = 'جدولة الموعد';
    cancelEditBtn.style.display = 'none';
}

// Display Appointments
function displayAppointments(appointments) {
    appointmentsTbody.innerHTML = '';
    
    if (appointments.length === 0) {
        appointmentsTbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 40px; color: var(--sonic-silver);">
                    لا توجد مواعيد متاحة
                </td>
            </tr>
        `;
        return;
    }
    
    // تصفية مواعيد اليوم فقط
    const today = new Date().toISOString().split('T')[0];
    const todayAppointments = appointments.filter(apt => {
        const aptDate = new Date(apt.date).toISOString().split('T')[0];
        return aptDate === today;
    });
    
    // إذا لم توجد مواعيد اليوم، اعرض جميع المواعيد
    const appointmentsToShow = todayAppointments.length > 0 ? todayAppointments : appointments.slice(0, 5);
    
    appointmentsToShow.forEach(appointment => {
        const row = createAppointmentRow(appointment);
        appointmentsTbody.appendChild(row);
    });
}

// Create Appointment Row
function createAppointmentRow(appointment) {
    const row = document.createElement('tr');
    row.setAttribute('data-id', appointment.id);
    
    // تنسيق التاريخ
    const date = new Date(appointment.date);
    const formattedDate = `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
    
    // تنسيق الوقت
    const timeStr = appointment.time || '10:00';
    const ampm = appointment.ampm || 'AM';
    const formattedTime = `${timeStr} ${ampm}`;
    
    // حالة الموعد
    const status = appointment.status || 'pending';
    const statusClass = `status-${status}`;
    const statusText = {
        'pending': 'قيد الانتظار',
        'confirmed': 'مؤكد',
        'cancelled': 'ملغي'
    }[status] || 'قيد الانتظار';
    
    row.innerHTML = `
        <td>${appointment.patientName || 'غير محدد'}</td>
        <td>${appointment.doctor || 'غير محدد'}</td>
        <td>${formattedDate}</td>
        <td>${formattedTime}</td>
        <td>${appointment.reason || 'غير محدد'}</td>
        <td><span class="status-badge ${statusClass}">${statusText}</span></td>
        <td>
            <div class="action-buttons">
                <button class="btn-edit" onclick="editAppointment('${appointment.id}')">
                    <i class="fas fa-edit"></i> تعديل
                </button>
                <button class="btn-delete" onclick="deleteAppointment('${appointment.id}')">
                    <i class="fas fa-trash"></i> حذف
                </button>
            </div>
        </td>
    `;
    
    return row;
}

// View All Appointments
function viewAllAppointments() {
    // يمكنك إضافة نافذة منبثقة أو صفحة منفصلة لعرض جميع المواعيد
    alert('سيتم عرض جميع المواعيد في صفحة منفصلة');
    // loadAppointments(); // لإزالة التصفية
}

// Utility Functions

// Get Free Demo
function getFreeDemo() {
    const email = document.getElementById('demo-email')?.value;
    if (email) {
        alert(`شكراً لك! سيتم إرسال رابط العرض التجريبي إلى ${email}`);
    } else {
        alert('يرجى إدخال بريدك الإلكتروني');
    }
}

// Scroll to Appointments
function scrollToAppointments() {
    document.getElementById('appointments').scrollIntoView({ behavior: 'smooth' });
}

// Scroll to Top
function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Show Message
function showMessage(message, type = 'info') {
    // إنشاء عنصر الرسالة
    const messageEl = document.createElement('div');
    messageEl.className = `message message-${type}`;
    messageEl.textContent = message;
    messageEl.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        padding: 15px 30px;
        border-radius: 5px;
        color: white;
        font-weight: 600;
        z-index: 10000;
        animation: slideDown 0.3s ease;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
    `;
    
    // ألوان حسب النوع
    const colors = {
        success: 'hsl(120, 50%, 40%)',
        error: 'hsl(0, 70%, 50%)',
        warning: 'hsl(45, 100%, 50%)',
        info: 'hsl(220, 75%, 48%)'
    };
    
    messageEl.style.background = colors[type] || colors.info;
    
    document.body.appendChild(messageEl);
    
    // إزالة الرسالة بعد 3 ثوان
    setTimeout(() => {
        messageEl.style.animation = 'slideUp 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(messageEl);
        }, 300);
    }, 3000);
}

// Mock Data for Testing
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
            status: 'confirmed'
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

