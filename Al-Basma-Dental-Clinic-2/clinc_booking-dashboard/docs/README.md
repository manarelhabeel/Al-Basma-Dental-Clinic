# Al-Basma Clinic - نظام إدارة عيادة الأسنان

نظام شامل لإدارة عيادة الأسنان يتضمن صفحة هبوط للعملاء ولوحة تحكم كاملة للإدمن.

## المميزات

### صفحة الهبوط (Landing Page)

- ✅ واجهة مستخدم حديثة ومتجاوبة
- ✅ عرض خدمات العيادة والأطباء
- ✅ حجز مواعيد مباشرة من الموقع
- ✅ تصميم متجاوب يعمل على جميع الأجهزة

### لوحة تحكم الإدمن (Admin Dashboard)

- ✅ نظام تسجيل دخول آمن
- ✅ لوحة تحكم شاملة مع إحصائيات
- ✅ إدارة المواعيد (إنشاء، تعديل، حذف، عرض)
- ✅ إدارة المرضى والأطباء والغرف
- ✅ تقارير وإحصائيات مفصلة
- ✅ إعدادات النظام
- ✅ تصميم متجاوب مع sidebar قابل للطي

## الملفات

### صفحة الهبوط

- `index.html` - الصفحة الرئيسية للعملاء
- `styles.css` - ملف التنسيقات مع متغيرات الألوان
- `script.js` - ملف JavaScript للتعامل مع API

### لوحة تحكم الإدمن

- `login.html` - صفحة تسجيل الدخول
- `admin-dashboard.html` - لوحة التحكم الرئيسية
- `admin-styles.css` - ملف التنسيقات للوحة التحكم
- `admin-script.js` - ملف JavaScript للوحة التحكم

### API

- `Al-Basma_Clinic_API.postman_collection.json` - مجموعة Postman للـ API endpoints

## التثبيت والاستخدام

### صفحة الهبوط

1. قم بفتح ملف `index.html` في المتصفح
2. يمكن للعملاء حجز المواعيد مباشرة من الصفحة

### لوحة تحكم الإدمن

1. افتح ملف `login.html` في المتصفح
2. سجل الدخول باستخدام:
   - **اسم المستخدم:** `admin`
   - **كلمة المرور:** `admin`
3. بعد تسجيل الدخول، سيتم توجيهك إلى لوحة التحكم

### إعدادات API

1. تأكد من أن API الخاص بك يعمل على `http://localhost:3000/api`
2. يمكنك تغيير رابط API في الملفات التالية:
   - `script.js` - المتغير `API_BASE_URL`
   - `admin-script.js` - المتغير `API_BASE_URL`

## API Endpoints

### 1. GET /api/appointments

جلب جميع المواعيد

**Response:**

```json
[
  {
    "id": "1",
    "patientName": "أحمد سالم",
    "doctor": "د. علي",
    "date": "2024-01-15",
    "time": "10:00",
    "ampm": "AM",
    "reason": "علاج الجذور",
    "status": "pending"
  }
]
```

### 2. POST /api/appointments

إنشاء موعد جديد

**Request Body:**

```json
{
  "patientName": "محمد علي",
  "doctor": "د. أحمد",
  "date": "2024-01-20",
  "time": "11:00",
  "ampm": "AM",
  "reason": "فحص دوري",
  "status": "pending"
}
```

### 3. PUT /api/appointments/:id

تحديث موعد موجود

**Request Body:**

```json
{
  "patientName": "أحمد سالم",
  "doctor": "د. علي",
  "date": "2024-01-15",
  "time": "10:00",
  "ampm": "AM",
  "reason": "علاج الجذور",
  "status": "confirmed"
}
```

### 4. DELETE /api/appointments/:id

حذف موعد

**Response:**

```json
{
  "message": "Appointment deleted successfully",
  "id": "1"
}
```

## استخدام Postman Collection

1. افتح Postman
2. اضغط على Import
3. اختر ملف `Al-Basma_Clinic_API.postman_collection.json`
4. قم بتحديث المتغير `base_url` في Collection Variables إذا لزم الأمر
5. ابدأ في اختبار الـ endpoints

## الألوان المستخدمة

النظام يستخدم متغيرات CSS للألوان:

- `--royal-blue-light`: اللون البرتقالي/الأزرق الملكي الفاتح (للأزرار والعناصر الرئيسية)
- `--oxford-blue-1`: الأزرق الداكن (للخلفيات والعناوين)
- `--carolina-blue`: البرتقالي/الأحمر البرتقالي (للأزرار عند hover)
- `--lavender-web`: اللافندر الفاتح (للخلفيات الثانوية)
- `--sonic-silver`: الرمادي (للنصوص الثانوية)

## المتطلبات

- متصفح حديث يدعم ES6+
- API backend يعمل على نفس النطاق أو يدعم CORS

## ملاحظات

- في حالة فشل الاتصال بالـ API، سيتم عرض بيانات تجريبية
- تأكد من أن API الخاص بك يدعم CORS إذا كان يعمل على نطاق مختلف
- يمكنك تخصيص الألوان من خلال تعديل متغيرات CSS في ملف `styles.css`

## الدعم

للمساعدة أو الاستفسارات، يرجى التواصل مع فريق التطوير.

---

© 2023 Al-Basma Dental Clinic Management System. All Rights Reserved.
