# IsItMe? 🎯

> *Tell us what happened. We'll tell you the truth — no sugarcoating.*

An AI-powered conflict analyzer that determines whether you're the problem in a situation. Brutally honest. Anonymous. Free to use.

---

## What It Does

Users describe a conflict or situation, pick a verdict tone, and the AI delivers a judgment:

- **NTA** — Not The A\*\*hole
- **YTA** — You're The A\*\*hole
- **ESH** — Everyone Sucks Here
- **NAH** — No A\*\*holes Here
- **INFO** — Need More Info

Each verdict includes a full analysis, drama score, and a breakdown of who started it, the biggest red flag, and actionable advice.

---

## Features

- 🔥 Three verdict tones — Brutal, Balanced, Gentle
- 📊 Drama Meter (0–100%)
- 🧩 Breakdown cards (Who Started It, Red Flag, Advice)
- 📤 Share your verdict to clipboard
- ✨ Smooth screen transitions & animated background
- 🖱️ Custom cursor (desktop) with mobile fallback
- 🔒 API key never exposed to users — proxied via serverless function

---

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | Vanilla HTML, CSS, JavaScript |
| AI | Groq API (Llama 3.3 70B) |
| Backend | Vercel Serverless Functions |
| Hosting | Vercel |

---

## Project Structure

```
IsItMe/
├── index.html        # App shell & all screens
├── style.css         # Styling & animations
├── script.js         # Frontend logic
└── api/
    └── analyze.js    # Serverless function — Groq proxy
```

---

## Running Locally

1. Clone the repo
   ```bash
   git clone https://github.com/yourusername/IsItMe.git
   cd IsItMe
   ```

2. Create a `.env` file in the root:
   ```
   GROQ_API_KEY=your_groq_api_key_here
   ```

3. Install Vercel CLI and run locally:
   ```bash
   npm install -g vercel
   vercel dev
   ```

4. Open `http://localhost:3000`

---

## Deploying to Vercel

1. Push to GitHub
2. Import the repo on [vercel.com](https://vercel.com)
3. Add environment variable:
   - `GROQ_API_KEY` = your Groq API key
4. Deploy ✅

---

## Environment Variables

| Variable | Description |
|---|---|
| `GROQ_API_KEY` | Your Groq API key from [groq.com](https://groq.com) |

---

## Getting a Free Groq API Key

1. Go to [groq.com](https://groq.com)
2. Sign up for a free account
3. Navigate to **API Keys**
4. Create a new key and add it to Vercel

---

Built by **Melody** · [IsItMe?](https://isitme.app)