# Arise Home Services – Internal Tools

Three tools in one React app:

- **RenoCalc**: services and costs, plus the Quote Builder (client details, labor/material split, markup).
- **Proposal Generator**: every saved quote becomes a proposal. Change its status, edit it (change orders), and generate the PDF.
- **Dashboard**: revenue, expenses and profit from proposals marked *Client agreed* or *Completed*.

## Run the app (frontend)

```
npm install
npm run dev
```

Open the `localhost` link it prints (usually http://localhost:5173).

This works on its own. If the backend isn't running, the app uses starter services and sample
dashboard data, and saves proposals in your browser only. A blue notice on each tab says so.

## Run the backend (saves to the database)

Needs MySQL. In a second terminal:

```
cd renocalc-backend
npm install
cp .env.example .env        # then put your MySQL password in .env
mysql -u root -p < db/schema.sql
npm start
```

Already have a `renocalc` database from before? Run this once instead of `schema.sql`:

```
mysql -u root -p < db/migrations/001_proposals.sql
```

Then refresh the app. The blue notices disappear and everything saves to the database.
See `renocalc-backend/README.md` for the API routes.

## How the pieces connect

1. **RenoCalc → Quote Builder**: enter client details, add services, set markup, then **Save Quote to Proposals**.
2. **Proposal Generator**: the quote appears as *In progress*. Open it to edit services or client info, then **Generate PDF**.
   Editing the services on a proposal the client already agreed to records a **change order**.
3. Mark it **Client agreed** or **Completed**. Only then does it count on the **Dashboard**, where
   expenses are split into Labor and materials by category (e.g. "Tile Installation materials").
