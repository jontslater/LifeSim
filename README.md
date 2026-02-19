# Life Sim

A BitLife-style life simulation powered by GPT. Your choices shape your life—anything is possible.

## Setup

1. Copy `.env.example` to `.env` and set your OpenAI API key:
   ```
   OPENAI_API_KEY=sk-your-key-here
   ```
2. Install dependencies: `npm install`
3. Run the app: `npm run dev`

This starts the API server on port 3001 and the Vite dev server on port 5173. Open http://localhost:5173 in your browser.

## Scripts

- `npm run dev` – Run both API and frontend
- `npm run test` – Run unit tests
- `npm run test:integration` – Run integration test (full game flow; requires OPENAI_API_KEY; skips if no key)
- `npm run test:integration:full` – Start server on port 3002, run integration test, then exit
- `npm run dev:client` – Frontend only (Vite)
- `npm run dev:server` – API only (Node)
- `npm run build` – Production build
- `npm run preview` – Preview production build (API must be run separately)

## Features

- **New Life** – Start a new simulated life; GPT generates the opening and 4 choices.
- **Choices** – Each turn you pick one of 4 options; stats and money update.
- **Custom action** – Type anything (e.g. "Try to become a vampire") for a single custom outcome.
- **Persistence** – Game state is saved; refresh the page to continue.
- **PWA** – Add to home screen on mobile for an app-like experience.

## Tech

- Frontend: React, Vite
- Backend: Node, Express
- AI: OpenAI GPT-3.5-turbo
