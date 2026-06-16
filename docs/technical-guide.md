# Technical Implementation Guide: City Service Request Dashboard

## Prerequisites

- Python 3.8 or higher
- pip (Python package manager)
- A modern web browser (Chrome, Firefox, Edge)

## Project Structure

```
service-request-tracker/
├── docs/
│   ├── business-statement.md
│   ├── logical-structure.md
│   └── technical-guide.md          (this file)
├── backend/
│   ├── app.py                      (Flask API server)
│   ├── database.py                 (SQLite initialization and helpers)
│   └── requirements.txt            (Python dependencies)
├── frontend/
│   ├── index.html                  (SPA HTML skeleton)
│   ├── style.css                   (Application styling)
│   └── app.js                      (Fetch API calls and DOM rendering)
└── start.sh                        (One-command launcher)
```

## Step-by-Step Construction

### 1. Backend — Database Layer (`backend/database.py`)

**Purpose:** Initialize SQLite database and provide query helper functions.

1. Import `sqlite3` from standard library.
2. Define `get_db_connection()` that:
   - Connects to `requests.db` in the `backend/` directory.
   - Sets `row_factory` to `sqlite3.Row` for dictionary-like access.
   - Returns the connection object.
3. Define `init_db()` that:
   - Calls `get_db_connection()`.
   - Executes a `CREATE TABLE IF NOT EXISTS` statement for `service_requests` with columns: `id` (INTEGER PRIMARY KEY AUTOINCREMENT), `title` (TEXT NOT NULL), `description` (TEXT NOT NULL), `category` (TEXT NOT NULL), `status` (TEXT DEFAULT 'Open'), `created_at` (TEXT DEFAULT (datetime('now', 'localtime'))).
   - Commits and closes the connection.
4. Call `init_db()` at import time so the table is created on first load.

### 2. Backend — API Server (`backend/app.py`)

**Purpose:** Expose REST endpoints for CRUD operations.

1. Import `Flask`, `request`, `jsonify` from flask; import `database` module.
2. Create Flask app instance.
3. Configure CORS by adding `after_request` decorator that sets `Access-Control-Allow-Origin: *` header (allows frontend on any port to call the API).
4. Define routes:

   **GET /api/requests**
   - Read optional query parameter `status`.
   - Get DB connection.
   - If status provided, execute `SELECT * FROM service_requests WHERE status = ? ORDER BY created_at DESC`.
   - Otherwise execute `SELECT * FROM service_requests ORDER BY created_at DESC`.
   - Fetch all results, convert each row to dict, return as JSON array.

   **POST /api/requests**
   - Parse JSON body to get `title`, `description`, `category`.
   - Validate that all three fields are present and non-empty; return 400 error if not.
   - Get DB connection, insert row, commit.
   - Query the inserted row by lastrowid, return it as JSON with 201 status.

   **PUT /api/requests/<id>**
   - Parse JSON body to get `status`.
   - Validate status is one of: `Open`, `In Progress`, `Resolved`.
   - Get DB connection, execute UPDATE, commit.
   - Query the updated row, return it as JSON.
   - If no row found, return 404.

   **GET /api/requests/<id>**
   - Get DB connection, query by id.
   - If found, return row as JSON.
   - If not found, return 404.

5. Add `if __name__ == '__main__'` block that runs the app on `0.0.0.0:5000` with debug mode on.

### 3. Frontend — HTML Skeleton (`frontend/index.html`)

**Purpose:** Provide the structure for the single-page application.

1. Standard HTML5 doctype and head with `<meta charset="UTF-8">` and viewport meta.
2. Title: "City Service Request Dashboard".
3. Link `style.css` in `<head>`.
4. In `<body>`:
   - A `<header>` with an `<h1>` title and a `<button id="newRequestBtn">` labeled "+ New Request".
   - A `<main>` container with:
     - A filter section: `<select id="statusFilter">` with options "All", "Open", "In Progress", "Resolved".
     - A `<table>` with `<thead>` containing columns: ID, Title, Category, Status, Created, Actions.
     - A `<tbody id="requestsBody">` that will be populated by JavaScript.
   - A `<div id="modal">` (initially hidden) that serves as a form overlay for creating new requests. Contains:
     - A form with fields: `title` (text input), `description` (textarea), `category` (select with options: Pothole, Graffiti, Streetlight, Park, Sanitation, Other).
     - Cancel and Submit buttons.
   - Script tag loading `app.js` at the end of `<body>`.
5. The modal overlay uses `position: fixed` covering the full viewport with a semi-transparent background.

### 4. Frontend — Styling (`frontend/style.css`)

**Purpose:** Clean, professional styling for the dashboard.

1. Use a sans-serif font family (`system-ui, -apple-system, sans-serif`).
2. Apply CSS reset (box-sizing border-box, margin/padding reset on body).
3. Style the header with a dark background (#1a73e8 or similar blue), white text, padding, flexbox layout.
4. Style the "New Request" button with a contrasting color (green or white outline).
5. Style the filter bar with margin, padding, inline select element.
6. Style the table with:
   - Full width, collapsed borders.
   - Header row with light gray background.
   - Alternating row colors (zebra striping) for readability.
   - Status badges: Open (green), In Progress (orange/yellow), Resolved (gray).
   - Action buttons to change status (small, rounded).
7. Style the modal overlay:
   - Fixed position covering viewport, dark translucent background.
   - Centered white card with rounded corners, shadow, padding.
   - Form inputs full width, stacked vertically.
   - Submit and Cancel buttons side by side.
8. Make table responsive via horizontal scroll on small screens.

### 5. Frontend — Application Logic (`frontend/app.js`)

**Purpose:** Handle API calls and DOM manipulation.

1. Define `API_BASE = 'http://localhost:5000/api'`.
2. Define helper functions:

   **`fetchRequests(statusFilter)`**
   - Build URL: `GET /api/requests` with optional `?status=` query.
   - Fetch the URL, parse JSON response.
   - Call `renderRequests(data)` with the result.

   **`renderRequests(requests)`**
   - Get `#requestsBody` element.
   - Clear innerHTML.
   - Loop through requests array, create table rows:
     - Each row shows ID, Title, Category, Status badge, Created date (formatted), and action buttons.
     - Action buttons: "Mark In Progress" (shown when status is "Open"), "Resolve" (shown when status is "In Progress"), "Reopen" (shown when status is "Resolved").
     - Each action button has a click handler that calls `updateRequest(id, newStatus)`.
   - If no requests, show a "No requests found" message spanning all columns.

   **`createRequest(title, description, category)`**
   - Call `POST /api/requests` with JSON body.
   - On success, close modal, re-fetch list.

   **`updateRequest(id, newStatus)`**
   - Call `PUT /api/requests/<id>` with JSON body `{status: newStatus}`.
   - On success, re-fetch list.

3. Wire up event listeners:

   - `#newRequestBtn` click: show modal (set `display: block`).
   - Modal cancel button or clicking overlay background: hide modal.
   - Modal form submit: prevent default, read form values, call `createRequest()`, reset form.
   - `#statusFilter` change: re-fetch requests with the selected filter.
   - DOMContentLoaded: initial fetch of all requests.

4. Use `async/await` for all fetch calls. Include `.catch()` with `console.error` and a simple error message displayed to the user.

### 6. Dependencies File (`backend/requirements.txt`)

```
flask==3.1.1
```

### 7. Startup Script (`start.sh`)

```bash
#!/bin/bash
cd "$(dirname "$0")"
echo "Installing dependencies..."
pip install -r backend/requirements.txt
echo "Starting backend server..."
python3 backend/app.py &
BACKEND_PID=$!
echo "Backend PID: $BACKEND_PID"
echo "Open frontend/frontend/index.html in your browser."
echo "Press Ctrl+C to stop."
wait $BACKEND_PID
```

## Interconnection Summary

1. The user opens `frontend/index.html` in a browser.
2. `app.js` runs on page load, fetching requests from `http://localhost:5000/api/requests`.
3. The Flask server at `backend/app.py` handles the request, queries SQLite via `backend/database.py`, and returns JSON.
4. `app.js` receives the JSON and renders it into the HTML table.
5. When the user submits a new request or changes status, `app.js` sends the appropriate POST/PUT request, and on success re-fetches the updated list.
6. The entire flow is stateless on the frontend — the backend is the single source of truth for all data.
