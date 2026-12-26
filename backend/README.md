<div dir="rtl">

# Task Manager API

## التشغيل

1. ثبّت الحزم: `npm install`
2. في ملف `.env` تأكد من وجود القيم الموجودة في `.env.example`، وأضف `ADMIN_INVITE_TOKEN`.
3. شغّل MongoDB (محلياً أو Atlas) ثم: `npm run dev`

لإنشاء حساب admin أرسل `adminInviteToken` مع بيانات التسجيل. بدونه يكون الحساب member.

## المسارات (Endpoints)

كل المسارات ما عدا register و login و upload-image تحتاج: `Authorization: Bearer <token>`

| Method | المسار | الصلاحية | Body / الملاحظات |
|---|---|---|---|
| POST | `/api/auth/register` | عام | name, email, password, adminInviteToken (اختياري) |
| POST | `/api/auth/login` | عام | email, password |
| GET / PUT | `/api/auth/profile` | مسجّل | name, email, password, profileImageUrl |
| POST | `/api/auth/upload-image` | عام | FormData باسم `image` (حتى 2MB) |
| GET | `/api/tasks?status=Pending` | مسجّل | يرجع `{ tasks, summary }`، والعضو يرى مهامه فقط |
| POST | `/api/tasks` | admin | title, dueDate, description, priority, assignedTo[], attachments[], todoChecklist[] |
| GET | `/api/tasks/:id` | admin أو المكلّف | |
| PUT / DELETE | `/api/tasks/:id` | admin | |
| PUT | `/api/tasks/:id/status` | admin أو المكلّف | status |
| PUT | `/api/tasks/:id/todo` | admin أو المكلّف | todoChecklist كاملة: `[{ text, completed }]` |
| GET | `/api/tasks/dashboard` | admin | إحصائيات كل المهام |
| GET | `/api/tasks/user-dashboard` | مسجّل | إحصائيات مهامي |
| GET | `/api/users` | admin | الأعضاء مع عدد مهام كل منهم |
| GET / DELETE | `/api/users/:id` | admin | |
| GET | `/api/reports/tasks` و `/api/reports/users` | admin | ملف Excel |

## الربط مع React

انسخ `frontend-example/api.js` إلى `src/utils/` وثبّت axios بالأمر `npm install axios`.

```js
import api from "../utils/api";

// تسجيل الدخول
const { data } = await api.post("/auth/login", { email, password });
localStorage.setItem("token", data.token);
// data.user.role يحدد الصفحة: admin أو member

// جلب المهام
const res = await api.get("/tasks", { params: { status: "Pending" } });
setTasks(res.data.tasks);

// رسالة الخطأ القادمة من الخادم
// catch (err) { setError(err.response?.data?.message || "حدث خطأ"); }

// تنزيل تقرير Excel
const file = await api.get("/reports/tasks", { responseType: "blob" });
const url = URL.createObjectURL(file.data);
const a = document.createElement("a");
a.href = url;
a.download = "tasks.xlsx";
a.click();
URL.revokeObjectURL(url);
```

</div>
