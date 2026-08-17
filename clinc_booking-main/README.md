# نظام حجز عيادة أسنان – Backend API

## وصف المشروع
هذا المشروع عبارة عن واجهة برمجية (Backend REST API) لنظام حجز مواعيد عيادة أسنان
مبني باستخدام Laravel.  
الفرونت إند منفصل ويتعامل مع هذا الباك إند عبر API فقط.

---

## الأدوار في النظام

### الأدمن (Admin)
- مشاهدة جميع المواعيد
- حذف أي موعد
- تعديل حالة الموعد
- مشاهدة جميع الأطباء
- مشاهدة جميع المرضى
- مشاهدة رسائل التواصل (Contact)

### الطبيب (Doctor)
- مشاهدة مواعيده فقط
- قبول أو رفض المواعيد
- لا يستطيع حذف المواعيد

### المريض (Patient)
- إنشاء حساب وتسجيل الدخول
- حجز موعد
- مشاهدة مواعيده فقط
- إلغاء موعده
- إرسال رسالة تواصل (Contact)

---

## التقنيات المستخدمة
- Laravel (PHP)
- MySQL
- Laravel Sanctum
- Postman

---

## حسابات جاهزة (Seeder)

### الأدمن
phone: 1111  
password: password  

### الطبيب
phone: 2222  
password: password  


## المصادقة (Authentication)

- تسجيل الدخول يرجع Bearer Token
- جميع الطلبات المحمية تحتاج:
Authorization: Bearer <token>
- تسجيل الدخول والتسجيل لا يحتاجان Token
   

   ## أهم الـ API Endpoints

### Auth
- POST /api/register
- POST /api/login

### Appointments
- GET /api/appointments
- POST /api/appointments
- PUT /api/appointments/{id}/status
- DELETE /api/appointments/{id}

### Contact
- POST /api/contact
- GET /api/contacts


## طريقة تشغيل المشروع محليًا

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve
