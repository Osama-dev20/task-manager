# 📋 Task Manager API

A REST API for a team task management app. Admins create tasks, assign them and track progress; members see their own tasks and update what they have completed.

## ✨ Features

- Sign up and log in with **JWT**, with hashed passwords
- Role-based access for `admin` and `member`
- Tasks with priority, due date and assignees
- Task checklists with automatic progress calculation
- Dashboard statistics for admins and members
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
| POST | `/api/tasks` | Admin | Create a task |
| GET | `/api/tasks/:id` | Admin or assignee | Get task details |
| PUT | `/api/tasks/:id` | Admin | Update a task |
| DELETE | `/api/tasks/:id` | Admin | Delete a task |
| PUT | `/api/tasks/:id/status` | Admin or assignee | Change status |
| PUT | `/api/tasks/:id/todo` | Admin or assignee | Update checklist |
| GET | `/api/tasks/dashboard` | Admin | Statistics for all tasks |
| GET | `/api/tasks/user-dashboard` | Logged in | Statistics for my tasks |

### Users & Reports

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/users` | Admin | List members with task counts |
| GET | `/api/users/:id` | Admin | Get a user |
| DELETE | `/api/users/:id` | Admin | Delete a user |
| GET | `/api/reports/tasks` | Admin | Tasks report (Excel) |
| GET | `/api/reports/users` | Admin | Members report (Excel) |

## 📁 Project Structure

```
backend/
├── config/        # Database connection
├── controllers/   # Route logic
├── middlewares/   # Auth and file upload
├── models/        # User and Task schemas
├── routes/        # Route definitions
└── server.js      # Entry point
```

## 👤 Author

**Osama Alkhatib** · [GitHub](https://github.com/Osama-dev20) · [LinkedIn](https://www.linkedin.com/in/osama-alkhatib-a5180b331/)