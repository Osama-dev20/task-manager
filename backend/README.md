# 📋 Task Manager API

A REST API for a team task management app. Admins and managers create, assign and track tasks; members see their own assignments and update completion. Only admins manage roles, delete accounts, and delete tasks.

## ✨ Features

- Sign up and log in with **JWT**, with hashed passwords
- Role-based access for `admin`, `manager` and `member`
- Tasks with priority, due date and assignees
- Task checklists with automatic progress calculation
- Dashboard statistics for admins, managers, and members
- **Excel** report export
- Profile image upload

## 🛠️ Tech Stack

Node.js · Express 5 · MongoDB · Mongoose · JWT · bcryptjs · Multer · ExcelJS

## 🚀 Getting Started

**Prerequisites:** Node.js 20.19 or later, and MongoDB (local or Atlas).

```bash
git clone <repository-url>
cd <repository-folder>/backend
npm install
```

Create a `.env` file inside the `backend` folder:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/task-manager
JWT_SECRET=your_long_random_secret
ADMIN_INVITE_TOKEN=your_admin_invite_code
```

Start the development server:

```bash
npm run dev
```

The API runs at `http://localhost:5000`.

> To create an admin account, send `adminInviteToken` matching `ADMIN_INVITE_TOKEN` when registering. Otherwise the account is a `member`.

## Three user roles

| Permission | Admin | Manager | Member |
|---|---|---|---|
| View all tasks and workspace dashboard | Yes | Yes | No — assigned only |
| Create, edit and assign tasks | Yes | Yes | No |
| Update status and checklist | All tasks | All tasks | Assigned tasks; toggle completion only |
| Delete tasks | Yes | No | No |
| Read team directory | Yes | Yes | No |
| Promote/demote team accounts | Yes | No | No |
| Delete team accounts | Yes | No | No |
| Export task report | Yes | Yes | No |
| Export team workload report | Yes | No | No |
| Own profile and preferences | Yes | Yes | Yes |

**Manager creation:** register a normal account without an admin invitation code. Sign in as an administrator and choose Team Members → Make manager → Confirm role change. This updates only the existing user's role. The account's credentials and other data remain. After logging in again (or refreshing the page), the promoted account is routed to `/manager/dashboard`. Revert with Make member. No database migration is needed if you reuse the same MongoDB URI. Do not use a production .env as an example file.

Roles are looked up from MongoDB for every authenticated request. A previously issued JWT cannot preserve Manager rights after demotion. Signup and profile updates cannot set a role; only the protected administrator role endpoint can promote/demote a team account.

## 🔗 API Endpoints

Protected routes require the header `Authorization: Bearer <token>`.

### Auth

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create an account |
| POST | `/api/auth/login` | Public | Log in |
| GET | `/api/auth/profile` | Logged in | Get profile |
| PUT | `/api/auth/profile` | Logged in | Update profile |
| POST | `/api/auth/upload-image` | Public | Upload an image (`image` field, max 2MB) |

### Tasks

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/tasks` | Logged in | List tasks, filter with `?status=` |
| POST | `/api/tasks` | Admin, Manager | Create a task |
| GET | `/api/tasks/:id` | Admin, Manager or assignee | Get task details |
| PUT | `/api/tasks/:id` | Admin, Manager | Update a task |
| DELETE | `/api/tasks/:id` | Admin | Delete a task |
| PUT | `/api/tasks/:id/status` | Admin, Manager or assignee | Change status |
| PUT | `/api/tasks/:id/todo` | Admin, Manager or assignee | Update checklist |
| GET | `/api/tasks/dashboard` | Admin, Manager | Statistics for all tasks |
| GET | `/api/tasks/user-dashboard` | Logged in | Statistics for my tasks |

### Users & Reports

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/users` | Admin, Manager | List team accounts with task counts (safe fields only) |
| PUT | `/api/users/:id/role` | Admin | Promote to manager or demote to member |
| GET | `/api/users/:id` | Admin | Get a user |
| DELETE | `/api/users/:id` | Admin | Delete a user |
| GET | `/api/reports/tasks` | Admin, Manager | Tasks report (Excel) |
| GET | `/api/reports/users` | Admin | Members report (Excel) |

Example role-update body (admin JWT required):

```json
{ "role": "manager" }
```

To return a manager to member, send `{"role":"member"}`. Other role values are rejected. Admin accounts cannot be changed or removed using the team-account endpoints.

## Tests

```bash
npm test
```

Node tests verify schema validation, task scope, role mutation, member checklist restrictions and the real Express route middleware for all three roles using a mocked database. No real MongoDB credentials are used. Run live database and browser checks locally with your existing MongoDB connection.

## 📁 Project Structure

```
backend/
├── config/        # Database connection
├── controllers/   # Route logic
├── middlewares/   # Auth and file upload
├── models/        # User and Task schemas
├── routes/        # Route definitions
├── utils/roles.js # Centralized permission policy
├── tests/         # Automated authorization tests
└── server.js      # Entry point
```

## 👤 Author

**Osama Alkhatib** · [GitHub](https://github.com/Osama-dev20) · [LinkedIn](https://www.linkedin.com/in/osama-alkhatib-a5180b331/)