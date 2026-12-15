# UI Auditor

Upload a UI screenshot and get a WCAG 2.1 AA accessibility and UX review with ready-to-copy Tailwind CSS fixes.

## Features

- **Screenshot Upload & Validation:** Drag-and-drop or browse PNG, JPEG, and WebP screenshots up to 4 MB.
- **1-Click Sample Screens:** Built-in test mockups (pricing page, checkout form, analytics dashboard) rendered to PNG on the fly so you can test without uploading a file.
- **Structured AI Review:** Uses Gemini 3.6 Flash (`@google/genai`, with automatic fallback to `gemini-3.5-flash-lite`) and Zod validation to return a 0–100 score, a short summary, 4–8 concrete issues, and a fixed HTML + Tailwind preview.
- **Actionable Dashboard:** Filter findings by severity (`Critical`, `Warning`, `Suggestion`), copy individual fixes or all code at once, compare Before vs After visually, zoom into screenshots, revisit `localStorage` history, and export `.md` or `.json` reports.

## Tech Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS + `lucide-react`
- Google GenAI SDK (`@google/genai`, `gemini-3.6-flash`)
- Zod

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Add your Gemini API key in `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Open `.env.local` and replace `your_api_key_here` with a key from [Google AI Studio](https://aistudio.google.com/apikey).

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000`.
