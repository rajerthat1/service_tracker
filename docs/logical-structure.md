# Logical Structure Document: City Service Request Dashboard

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser (Client)                      │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              Single Page Application                    │ │
│  │  ┌────────────┐  ┌───────────┐  ┌──────────────────┐  │ │
│  │  │ index.html │  │ style.css │  │    app.js        │  │ │
│  │  │ (HTML      │  │ (UI       │  │ (fetch API calls, │  │ │
│  │  │  skeleton) │  │  styling) │  │  DOM rendering)  │  │ │
│  │  └────────────┘  └───────────┘  └──────────────────┘  │ │
│  └────────────────────────────────────────────────────────┘ │
│                           │  HTTP REST (JSON)               │
└───────────────────────────┼─────────────────────────────────┘
                            │
┌───────────────────────────┼─────────────────────────────────┐
│                  Flask Web Server (Backend)                  │
│  ┌────────────────────────────────────────────────────────┐ │
│  │                    app.py                               │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │ │
│  │  │ Route:       │  │ Route:       │  │ Route:       │ │ │
│  │  │ GET          │  │ POST         │  │ PUT          │ │ │
│  │  │ /api/requests│  │ /api/requests│  │ /api/requests│ │ │
│  │  │              │  │              │  │ /<id>        │ │ │
│  │  └──────────────┘  └──────────────┘  └──────────────┘ │ │
│  └────────────────────────────────────────────────────────┘ │
│                           │                                  │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              SQLite Database (requests.db)              │ │
│  │  ┌──────────────────────────────────────────────────┐  │ │
│  │  │  Table: service_requests                         │  │ │
│  │  │  ├── id          (INTEGER PRIMARY KEY AUTOINCREMENT) │ │
│  │  │  ├── title       (TEXT NOT NULL)                 │  │ │
│  │  │  ├── description (TEXT NOT NULL)                 │  │ │
│  │  │  ├── category    (TEXT NOT NULL)                 │  │ │
│  │  │  ├── status      (TEXT DEFAULT 'Open')           │  │ │
│  │  │  └── created_at  (TEXT DEFAULT current timestamp)│  │ │
│  │  └──────────────────────────────────────────────────┘  │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## Data Flow

```
User Action               Frontend                  Backend                  Database
───────────               ────────                  ───────                  ────────
Submit form  ─────────>   app.js calls              app.py routes            INSERT INTO
                           POST /api/requests         request to handler      service_requests
                                                                             
View list    ─────────>   app.js calls              app.py routes            SELECT * FROM
                           GET /api/requests          query builder           service_requests
                                                                             
Update       ─────────>   app.js calls              app.py routes            UPDATE
status                    PUT /api/requests/<id>      request to handler      service_requests
```

## API Contract

| Method | Endpoint | Request Body | Response | Description |
|---|---|---|---|---|
| GET | /api/requests | `?status=Open` (optional) | `[{id, title, description, category, status, created_at}]` | List all requests, optionally filtered by status |
| POST | /api/requests | `{title, description, category}` | `{id, title, description, category, status: "Open", created_at}` | Create a new service request |
| PUT | /api/requests/\<id\> | `{status}` | `{id, title, description, category, status, created_at}` | Update the status of a request |
| GET | /api/requests/\<id\> | — | `{id, title, description, category, status, created_at}` | Get a single request by ID |
