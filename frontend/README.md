# Task Manager — Frontend

A responsive React workspace for the supplied Express/MongoDB Task Manager API. The initial login and registration design is preserved; the admin/manager/member pages have an original, consistent blue and white interface.

## Quick start

1. Run the updated backend (in a separate terminal, keeping your existing .env):
   ```bash
   cd backend
   npm install
   npm run dev
   ```
   Make sure MongoDB is connected. The supplied backend is configured for port 5000.
2. Replace your existing `frontend` directory with this one (keep a backup first).
3. Open a new terminal:
   ```bash
   cd frontend
   npm ci
   npm run dev
   ```
4. Open the URL printed by Vite (usually http://localhost:5173).
5. Register a member normally. To create an administrator, enter the matching `ADMIN_INVITE_TOKEN` configured in your **backend** .env file. Never put that token or database credentials in the frontend.
6. Sign in as admin, open **Team Members**, select **Make manager** next to a member, then confirm. Log in again with that account to open `/manager/dashboard`. Admins can revert privileges with **Make member**.

The default API URL is http://localhost:5000. To change it, copy `.env.example` to `.env` and set `VITE_API_URL` to the backend's origin (without `/api`), then restart Vite.

## Implemented functionality

| Feature | Admin | Manager | Member |
| --- | --- | --- | --- |
| Login, JWT session and logout | Yes | Yes | Yes |
| Dashboard and task listings | All tasks | All tasks | Assigned tasks |
| Task details, checklist, status changes | All tasks | All tasks | Assigned tasks; toggle completion |
| Create, edit, assign tasks and attachments | Yes | Yes | No |
| Delete tasks | Yes | No | No |
| Bulk status updates | Yes | Yes | No |
| Team directory | Yes | Read-only | No |
| Promote/demote or remove team accounts | Yes | No | No |
| Calendar and deadline reminders | All tasks | All tasks | Assigned tasks |
| Download task Excel report | Yes | Yes | No |
| Download team Excel report | Yes | No | No |
| Profile edit and browser preferences | Yes | Yes | Yes |

Calendar and deadline reminders are derived from actual task data. No notification service or email delivery is simulated. Preferences are stored in the browser per account. Search, priority filtering, pagination and sorting are client-side because the supplied list endpoint returns all scoped tasks. Bulk status updates use the existing single-task endpoint, and partial failures are reported. Attachments are URL links, as in the existing Task schema.

The updated backend supports `admin`, `manager` and `member`. Administrators can promote and demote team accounts using `PUT /api/users/:id/role`. Managers have their own /manager route tree with shared task management screens. This update does not add SQL, external cloud integrations or push/email delivery.

## API contract

The frontend uses the backend's actual paths:
- `POST /api/auth/login`, `POST /api/auth/register`, `GET/PUT /api/auth/profile`, `POST /api/auth/upload-image`
- `GET /api/tasks/dashboard`, `GET /api/tasks/user-dashboard`
- `GET/POST /api/tasks`, `GET/PUT/DELETE /api/tasks/:id`, `PUT /api/tasks/:id/status`, `PUT /api/tasks/:id/todo`
- `GET /api/users`, `DELETE /api/users/:id`, `PUT /api/users/:id/role` (Admin only for role changes and account deletion)
- `GET /api/reports/tasks`, `GET /api/reports/users`

All protected calls carry the JWT in the Authorization header. The frontend route guard uses the backend profile to verify the session on reload; the Express backend remains the authority for access control.

## Source structure

```
src/
  components/
    Inputs/         Existing auth controls
    layouts/        Auth and workspace layouts
    workspace/      Shared UI, responsive styles
  context/          Authentication state
  hooks/            Resource loading with cancellation
  pages/
    Admin/          Admin and manager task/team pages
    Auth/           Login and signup
    User/           Member pages
    Shared/         Calendar, settings, shared task/dashboard views
  routes/           Role-based route guard
  utils/            API paths, requests and task utilities
tests/              Optional browser smoke test
```

## Validation

Run:
```bash
npm run lint
npm run build
```

Optional smoke test: install Python Playwright and its Chromium browser separately, run `npm run build`, then run `python tests/smoke_test.py`. On Windows, use `py tests/smoke_test.py`. You may set `CHROMIUM_PATH` to your Chromium executable; if not set, Playwright uses its installed browser. The script intercepts production build assets and mock API responses matching the supplied backend's route contract; it never connects to MongoDB and does not use your secrets. The report download test verifies the download request and filename, not a real Excel workbook.

The browser test includes promotion, demotion, Manager login and task creation/editing, direct forbidden frontend route navigation, read-only team directory, and restricted report controls. Use the backend tests for server-side access checks. The actual MongoDB/Atlas connection and live report generation must be tested locally with the updated backend.

## Backend notes for later hardening

- Do not share the backend .env file or commit secrets. Rotate credentials if exposed.
- Authorize actions in the backend, not just in the frontend. The current backend already checks role and task assignment.
- The backend recalculates progress from checklist updates. Its status endpoint only synchronizes progress on completion; reopening a task may retain the old progress until a checklist update. The UI displays the returned server values.
- Members can only toggle existing checklist items on the backend; text and item identity cannot be changed. Admins and managers may edit checklist content.
