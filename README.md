# Estudio

A calm daily Spanish study site (Mexican Spanish). It opens on today's plan: flashcards, reading, verb conjugations and the focus of the day, each with a timer.

Plain HTML, CSS and JavaScript: no build step. Serve the folder as static files.

- `index.html`: page shell
- `js/app.js`: Today (one step at a time, focus mode, breaks, recall), flashcards (spaced repetition), my cards, cheat sheets, week, progress, garden
- `js/plants.js`: the plant drawings and the 24 varieties to collect
- `js/mistakes.js`: My mistakes (every correction in one place, with practice) and the "fix it yourself first" checking
- `js/plan.js`: the 24-week grammar plan and its "try it first" sentences
- `js/quick.js`: the quick questions for My 5 verbs
- `#practice` (in `js/app.js`): the menu of every activity, open any day; extra practice never changes the plan or streak
- `js/repeats.js`: warns when a new word looks like a card you already have
- `js/tidy.js`: one-time card tidy-up (repeats combined, clearer wording)
- `js/verbs.js`: the 60 verbs and their conjugations
- `js/sheets.js`: cheat sheets and the break-time facts
- `js/sound.js`: chimes and background sounds (made in the browser, nothing downloaded)
- `css/style.css`: look and feel, day and night themes
- `js/deck.js`: 300-card starter deck
- `js/i18n.js`: English and Spanish interface text, weekly topics and prompts
- `js/sync.js`: sync between devices through Supabase (one private row per user)
- `js/config.js`: Supabase project URL and publishable key (public by design; never the secret key)

## Supabase table

```sql
create table public.study_state (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.study_state enable row level security;
create policy "read own" on public.study_state for select using (auth.uid() = user_id);
create policy "insert own" on public.study_state for insert with check (auth.uid() = user_id);
create policy "update own" on public.study_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update on public.study_state to authenticated;
```

## Run locally

```bash
python3 -m http.server 8000
```
