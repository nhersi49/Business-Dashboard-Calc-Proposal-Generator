# Arise Home Services Business Platform

**A full-stack web app that replaced spreadsheet-based pricing, proposals and financial tracking for a real home renovation company.**

Built as an IT capstone project for [Arise Home Services LLC](#acknowledgments), a small business whose owner priced jobs by hand and pieced together revenue and costs from spreadsheets and bank statements.

**[▶ Live demo](https://arise-dashboard-noahhersi.vercel.app/)** · runs on sample data, nothing you enter is real

---

## The problem

The owner of Arise Home Services couldn't quickly answer basic questions about his business:

- How much revenue are we bringing in, and how much are we spending?
- Which jobs are actually profitable?
- What do labor and materials really cost on a typical job?

Every estimate was calculated by hand, every proposal was typed from scratch, and the numbers lived in separate spreadsheets.

## The solution

Three connected tools in one React app. A job moves through them without being re-typed:

```mermaid
flowchart LR
    A["Pricing Calculator<br/>build the estimate"] --> B["Proposal Generator<br/>edit + PDF"]
    B -->|client agrees| C["Business Dashboard<br/>revenue, costs, profit"]
    B -->|client declines| D["Not counted"]
```

| Tool | What it does for the business |
| --- | --- |
| **Pricing Calculator** | Stores labor and material costs per service, so every estimate is priced consistently, with markup and profit margin calculated automatically |
| **Proposal Generator** | Turns a saved estimate into an editable proposal, tracks its status, records change orders, and generates a client-ready PDF in one click |
| **Business Analytics Dashboard** | Shows revenue, expenses and profit from signed jobs only, with charts, filters and a yearly export for bookkeeping |

## My role

This was a six-person team project. **I built the Business Analytics Dashboard and connected the three tools into one workflow.**

- **Designed and built the dashboard in React**: summary cards, Chart.js charts (monthly revenue vs. expenses, profit by project), an expandable expense breakdown, and a project performance table
- **Wrote the financial logic as pure, testable functions** kept separate from the UI (totals, margins, monthly grouping, date-range filtering)
- **Integrated the three tools**: saved quotes flow into the Proposal Generator, and only proposals marked *Client agreed* or *Completed* count on the dashboard
- **Extended the Node.js/Express backend** with proposal-editing and dashboard endpoints, plus a database migration for the new fields
- **Built the proposal edit view**, including change-order tracking and the PDF layout
- **Wrote the user training guide** the owner and his staff use to run the system

## Features

**Dashboard**
- Revenue, expenses and profit cards with profit margin; turns red on a loss
- Filters by project and date range (last 30 or 90 days, this year, or a custom range) that update every chart at once
- Expenses split into labor and materials by trade, so the owner can price future jobs from real costs
- Click any category or project to drill into where the money went
- One-click CSV export of a year's completed work for the bookkeeper

**Proposals**
- Status workflow: In progress → Client agreed → Completed (or No longer interested)
- Edit services, quantities and prices after the quote; changes to an agreed proposal are recorded as numbered change orders
- Client-facing PDFs show final prices only, never internal costs or markup

**Pricing**
- Client details captured first and carried through to the proposal
- Base cost broken down by labor, materials and category, with live markup and margin

## Engineering highlights

- **Separation of concerns:** components only render; calculations, data access and PDF generation each live in their own modules
- **SQL injection protection:** every query uses parameterized placeholders. Tested by submitting an injection string as a client name; it was stored as plain text
- **Price snapshots:** each proposal stores the costs it was quoted at, so updating a service's price never silently changes past proposals
- **Graceful fallback:** if the API is unreachable, the app switches to sample data and browser storage and shows a clear notice, so it can always be demoed
- **Transactional writes:** a proposal and its line items are saved together in one database transaction, or not at all
- **Validated inputs** on both the client and the server (quantities, costs, dates, allowed statuses)

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, Chart.js (react-chartjs-2), jsPDF |
| Backend | Node.js, Express, REST API |
| Database | MySQL (schema + migration scripts) |
| Tooling | Git/GitHub, oxlint, Vercel (hosting) |

## Screenshots

| Business dashboard | Proposal editor |
| --- | --- |
| ![Dashboard](docs/dashboard.png) | ![Proposal editor](docs/proposal-editor.png) |

[View a sample generated proposal (PDF)](docs/sample-proposal.pdf)

## Run it locally

**Frontend** (works on its own with sample data):

```bash
npm install
npm run dev
```

Open the link it prints (usually http://localhost:5173).

**Backend** (optional, saves to a database; needs MySQL):

```bash
cd renocalc-backend
npm install
cp .env.example .env        # add your MySQL password
mysql -u root -p < db/schema.sql
npm start
```

API routes are documented in [`renocalc-backend/README.md`](renocalc-backend/README.md).

## Project structure

```
src/
├── components/
│   ├── Dashboard/           # charts, summary cards, filters, CSV export
│   ├── ProposalGenerator/   # proposal list, editor, PDF builder, data layer
│   ├── RenoCalc/            # services table, quote builder
│   └── shared/              # UI building blocks, status definitions
├── api.js                   # all calls to the backend
└── App.jsx
renocalc-backend/
├── routes/                  # services, quotes/proposals, dashboard
├── db/                      # schema and migrations
└── server.js
```

## What I learned

- Turning a non-technical client's meeting notes into concrete features, and cutting what wasn't needed
- Designing a data model that serves three tools at once (one record is a quote, a proposal and a dashboard entry)
- Choosing the right chart for each business question, and keeping the numbers consistent everywhere they appear
- Working in a shared codebase with Git branches, pull requests and integration across teammates' code

## Acknowledgments

Built by **Team Nailed-IT**: Aysha Khan, Marco Hanna, Salma Aziz Jamal, Noah Hersi, Noah Abay and Rania El-Sayed.
Thanks to our sponsor, Moe Talha of Arise Home Services LLC, and Professor Radcliffe.

## Contact

**Noah Hersi** · [LinkedIn](https://www.linkedin.com/in/noahhersi49) · [Email](mailto:nhersi49@gmail.com)
