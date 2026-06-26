# Drawn & Guess 🎨

A real-time multiplayer drawing and guessing game — like Skribbl.io — built with React, TypeScript, Vite, Supabase Realtime, and deployed on Vercel.

## How It Works

- 2–4 players join a room via a shareable link
- Each round, one player is the **drawer** — they pick a secret word from 3 options and draw it on the canvas
- Other players type guesses in the chat — faster correct guesses earn more points
- Players rotate as drawer; after all configured rounds, the highest scorer wins

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript |
| Bundler | Vite |
| Routing | React Router v6 |
| Realtime | Supabase Realtime Broadcast |
| Hosting | Vercel |

No database tables needed — all game state flows through Supabase's ephemeral broadcast channels (no data stored).

## Quick Start

### 1. Clone & install

```bash
git clone <your-repo>
cd drawn-and-guess
npm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a free project.
2. In your project dashboard: **Project Settings → API**
3. Copy **Project URL** and **anon public** key.

### 3. Configure environment variables

```bash
cp .env.example .env
# Edit .env and paste your values:
# VITE_SUPABASE_URL=https://xxxx.supabase.co
# VITE_SUPABASE_ANON_KEY=eyJhbGci...
```

### 4. Run locally

```bash
npm run dev
# Open http://localhost:5173
```

Open two browser tabs, host a room in one, join with the code in the other.

## Deploy to Vercel

1. Push your repo to GitHub.
2. Import project on [vercel.com](https://vercel.com/new).
3. In **Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy — Vercel auto-detects Vite.

The `vercel.json` already handles SPA routing rewrites.

## Game Rules

- **Rounds**: configurable 2–5 per game (each round = every player draws once)
- **Draw time**: configurable 60–120 seconds per turn
- **Scoring (guesser)**: 100–300 pts based on speed; later guessers get fewer pts
- **Scoring (drawer)**: up to 100 pts based on how many players guessed correctly
- The drawer cannot guess; they can only draw

## Project Structure

```
src/
  components/
    DrawingCanvas.tsx   # Canvas with pen/eraser/colors/sizes
    ChatBox.tsx         # Chat + guess input
    Scoreboard.tsx      # Live player scores
    TimerBar.tsx        # Animated countdown bar
    WordHint.tsx        # Underscored word hint display
  hooks/
    useRoom.ts          # Core multiplayer state machine
  lib/
    supabase.ts         # Supabase client init
    roomCode.ts         # Room code + player ID generation
    scoring.ts          # Point calculation
  data/
    words.ts            # Word bank + hint utilities
  pages/
    HomePage.tsx        # Create / join room
    RoomPage.tsx        # All game phases
  types/
    game.ts             # All TypeScript types
  styles/
    tokens.css          # Design tokens
```
