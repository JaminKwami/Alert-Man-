# Alert Man (AM)

**Office Correspondence Tracking & Reminder System**

A full-stack internal tool for tracking, assigning, and managing office correspondence — built with React + Django REST Framework.

---

## Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, TanStack Query, React Hook Form, Framer Motion |
| Backend | Django 5, Django REST Framework, SimpleJWT |
| Database | PostgreSQL |
| Auth | JWT (8h access / 7d refresh w/ blacklist) |
| Background | Celery + Redis (or `manage.py process_reminders` via cron) |
| Design System | Lux UI — DM Sans, CSS custom properties, light/dark |

---

## Features

- **Correspondence logging** — AM-YYYY-NNNN auto IDs, attachments (10MB max), full audit trail
- **Assignment workflow** — assign to user or department, full history
- **Status tracking** — 9-stage pipeline with change logs and remarks
- **Reminders** — due-today, 3-days-out, overdue, meeting tomorrow, stale pending
- **Calendar view** — monthly grid with due dates and meeting notices
- **Notifications** — in-app bell with unread count, mark all read
- **Reports** — summary stats, pending/completed/overdue/upcoming/by-department tabs
- **Role-based access** — admin / registry officer / directorate secretary / head / staff / management
- **Dark mode** — full Lux UI dark theme, persisted to localStorage

---

## Quick Start

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt

# Copy and fill in environment variables
copy .env.example .env

python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at **http://localhost:5173**, API proxy to **http://localhost:8000**.

---

## Environment Variables

### Backend (`backend/.env`)

```
SECRET_KEY=your-secret-key
DEBUG=True
DB_NAME=alertman
DB_USER=postgres
DB_PASSWORD=your-password
DB_HOST=localhost
DB_PORT=5432
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:5173
REDIS_URL=redis://localhost:6379/0
```

### Frontend (`frontend/.env`)

```
VITE_API_BASE_URL=http://localhost:8000
```

---

## User Roles

| Role | Permissions |
|---|---|
| `admin` | Full access — manage users, departments, all correspondence |
| `registry_officer` | Log, assign, manage all correspondence |
| `directorate_secretary` | Log/manage correspondence for their department |
| `directorate_head` | View all in their department, update status |
| `staff` | View own assigned correspondence |
| `management` | View all, read-only dashboard |

---

## Reminders

Run via cron or Celery Beat:

```bash
python manage.py process_reminders
```

Triggers notifications for: due in 3 days, due today, overdue, meeting tomorrow, meeting today, stale pending (7+ days).

---

## Project Structure

```
Alert-Man-/
├── backend/
│   ├── alertman/          # Django project settings, URLs, Celery
│   ├── accounts/          # User model, JWT auth, roles
│   ├── departments/       # Department CRUD
│   ├── correspondence/    # Core app — models, views, attachments, calendar
│   ├── notifications/     # In-app notification system
│   ├── reminders/         # Management command for reminder processing
│   ├── reports/           # Reporting views
│   └── auditlogs/         # Audit trail
└── frontend/
    └── src/
        ├── pages/         # Route pages (Login, Dashboard, Correspondence, etc.)
        ├── components/    # UI atoms + layout components
        ├── services/      # Axios API layer
        └── context/       # Auth + Theme providers
```
