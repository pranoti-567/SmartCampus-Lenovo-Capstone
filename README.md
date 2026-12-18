# SmartCampus – A Smart Student Management System

**Lenovo | Bharat Cares – Full Stack Development Capstone** · **SDG 4: Quality Education**

SmartCampus is a full-stack web application that brings student attendance, assignments, academic notices and personal reminders into one centralised platform.

## Features
- Dashboard with total students, attendance rate, assignments and notices
- Attendance management (Present / Absent)
- Assignment management (add, view, delete)
- Notice board (publish, view, delete)
- Smart reminders (add, complete, delete)
- Persistent storage using a LowDB JSON file

## Tech Stack
| Part | Tool |
| --- | --- |
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Node.js, Express.js |
| Database | LowDB (JSON file) |
| Hosting of code | GitHub |

## Run Locally
1. Install [Node.js](https://nodejs.org) (LTS)
2. `npm install`
3. `npm start`
4. Open http://localhost:3000

## Project Structure
```
SmartCampus-Lenovo-Capstone/
├── server.js        # Express server + REST API
├── package.json
├── data/db.json     # LowDB data file (created on first run)
└── public/          # index.html, style.css, script.js
```

## API Endpoints
`GET /api/stats` · `GET|POST /api/students` · `GET|POST|DELETE /api/attendance` · `GET|POST|DELETE /api/assignments` · `GET|POST|DELETE /api/notices` · `GET|POST|DELETE /api/reminders` · `PATCH /api/reminders/:id/toggle`

## Screenshots
Add screenshots of the running app here.

## Future Scope
Authentication, role-based access, MongoDB, notifications, assignment uploads, analytics, mobile app, cloud deployment.
