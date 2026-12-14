# RenoCalc — Node.js + MySQL Backend

## File Structure

```
renocalc-backend/
├── server.js              ← Entry point. Starts the Express server.
├── package.json           ← Dependencies list.
├── .env.example           ← Copy this to .env and fill in your DB credentials.
├── db/
│   ├── connection.js      ← MySQL connection pool (shared across all routes).
│   └── schema.sql         ← Run this once to create tables and seed starter data.
└── routes/
    ├── services.js        ← All CRUD endpoints for services and categories.
    ├── quotes.js          ← Quotes / proposals and their line items.
    └── dashboard.js       ← Read-only numbers for the Business Dashboard.
```

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Set up your database
Open MySQL and run the schema file:
```bash
mysql -u root -p < db/schema.sql
```
This creates the `renocalc` database, all tables, and loads the starter services.

**Already set up the database before the Proposal Generator was added?** Run the migration once
instead (it adds the client/proposal columns and converts old statuses):
```bash
mysql -u root -p < db/migrations/001_proposals.sql
```

### 3. Configure environment variables
```bash
cp .env.example .env
```
Then open `.env` and fill in your MySQL username and password.

### 4. Start the server
```bash
# Production
npm start

# Development (auto-restarts on file changes — requires nodemon)
npm run dev
```

The API will be available at **http://localhost:3001**

---

## API Endpoints

### Services
| Method | Endpoint                      | Description                          |
|--------|-------------------------------|--------------------------------------|
| GET    | /api/services                 | Get all active services              |
| GET    | /api/services/:id             | Get one service                      |
| POST   | /api/services                 | Add a new service                    |
| PUT    | /api/services/:id             | Update a service (costs, name, etc.) |
| DELETE | /api/services/:id             | Deactivate a service                 |
| GET    | /api/services/categories/all  | Get all categories (for dropdowns)   |

### Quotes
| Method | Endpoint                  | Description                              |
|--------|---------------------------|------------------------------------------|
| GET    | /api/quotes               | Get all quotes/proposals                 |
| GET    | /api/quotes/:id           | Get one quote with line items            |
| POST   | /api/quotes               | Save a new quote (status in_progress)    |
| PUT    | /api/quotes/:id           | Edit a proposal (client info, items)     |
| PUT    | /api/quotes/:id/status    | Update proposal status                   |
| DELETE | /api/quotes/:id           | Delete a quote                           |

Statuses: `in_progress`, `client_agreed`, `completed`, `not_interested`.
Only `client_agreed` and `completed` count on the dashboard.

### Dashboard
| Method | Endpoint                     | Description                                         |
|--------|------------------------------|-----------------------------------------------------|
| GET    | /api/dashboard/projects      | Every proposal as a project `{ id, name, status }`  |
| GET    | /api/dashboard/transactions  | Revenue + expenses (Labor, materials by category) for agreed/completed proposals |

### Security note
Every query uses `?` placeholders (parameterized queries), so values typed into the app are
never run as SQL. This is the standard protection against SQL injection.

---

## Example: Saving a Quote

**POST** `/api/quotes`
```json
{
  "client_name": "John Smith",
  "client_address": "12 Oak St",
  "project_title": "Kitchen Renovation",
  "quote_date": "2026-10-21",
  "markup_pct": 30,
  "items": [
    { "service_id": 1, "quantity": 200 },
    { "service_id": 4, "quantity": 500 }
  ]
}
```

**Response:**
```json
{
  "id": 1,
  "subtotal": 1650.00,
  "total": 2145.00,
  "profit_margin_pct": 23.08,
  "message": "Quote saved"
}
```

## Connecting to the React Front-End

The React app (in the folder above this one) already calls this API through `src/api.js`.
Run the app with `npm run dev` (port 5173); CORS in `server.js` allows that port.
