# MIHUOS — Personal Life Operating System

> **"Design Your Days. Build Your Dreams."**  
> **"A Better Version of Me, Every Single Day."**

MIHUOS is a quiet-luxury, editorial personal productivity and life-management command center built for Mihir's 2027 vision.

## Modules

1. **Overview Dashboard** — Personalized greeting, live date & clock, sunlit editorial hero with parallax, daily completion ring, today's priorities CRUD, KPI strip, weekly productivity summary, habit snapshot, savings ring, upcoming milestones, rotating quotes.
2. **2027 Vision Board** — 7 editorial photographic pillars with interactive detail modals, status tracking, custom photos, aspirations, and milestone checklists.
3. **Daily Routine & Habit Tracker** — Unlimited custom habits, daily checkboxes with date switching, streaks, missed-day count, 12-week heatmap, expandable notes, weekly consistency chart, and completion celebration.
4. **Study & Focus Center** — Working Pomodoro timer (Focus / Short Break / Long Break), custom durations, distraction tracker, 11 subjects, manual session logging, interactive weekly study calendar, and subject breakdown.
5. **Career Development Center** — 14 technical skills with resources/tasks/milestones, DSA tracker with LeetCode links & mistake notebook, job application pipeline, and international opportunity checklists (Germany, Japan, Global).
6. **Project Management Studio** — Kanban workspace with drag-and-drop and keyboard/button controls, milestones, notes, and screenshots for AgentShield, Original Game Development, Animation Portfolio, plus unlimited custom projects.
7. **Fitness & Transformation** — Zero fabricated baselines; real workout logging, sets/reps/weights, rest days, weekly strip, body measurements, weight chart, exercise database, PRs, milestones, and private progress photos.
8. **Finance & Savings** — Indian Rupee (`₹`) formatting, ₹2,00,000 target tracking, transactions (income/expense/savings), editable monthly budgets, savings goals, 6-month chart, and purchase wishlist.
9. **Travel & Adventure Explorer** — Photography-rich explorer for Japan, Bali, Switzerland, Dubai, Nepal, Assam, and Sikkim, plus an interactive adventure wishlist.
10. **Personal Journal** — Daily diary, mood selector, gratitude & achievements, challenges, reflections, future letters, and searchable private notes.
11. **Analytics & Reports** — Strictly calculated from stored records with 7/30/90-day views, charts, combined activity heatmap, and CSV/JSON exports.
12. **Calendar & Planner** — Daily, Weekly, and Monthly views aggregating events, deadlines, study sessions, workouts, and follow-ups with drag-and-drop rescheduling.
13. **Settings & Data Management** — Profile, 3 quiet-luxury themes (Warm Ivory, Classic Parchment, Evening Espresso), dashboard customization, JSON export/import, local snapshot backup/restore, reset controls, and honest Supabase adapter architecture (`src/lib/supabaseAdapter.ts`).

## Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run typecheck
npm run build
```

## Persistence & Cloud Sync

All personal records are persisted locally in the browser (`localStorage`). Cloud sync is **not** active by default. `src/lib/supabaseAdapter.ts` provides a clean integration boundary for future Supabase Auth + PostgreSQL RLS synchronization.
