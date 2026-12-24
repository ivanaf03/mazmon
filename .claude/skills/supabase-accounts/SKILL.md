---
name: supabase-accounts
description: Optional Google accounts with Supabase: tables, row-level security, cloud.js, sync.js, merging collections, choosing between runs and deleting an account. Use when talking about accounts, sign-in, cloud saves, sync, Supabase or privacy.
argument-hint: [task: sql, cloud, sync, account scene, privacy]
---

Task: $ARGUMENTS

Design reference: `docs/guide.md`, "Accounts" (SQL, setup steps, security and privacy) and "Deployment" (environment variables). The SQL is only there: do not copy it elsewhere.

## Principles

- Accounts are optional. Without one, collection and run live in `localStorage`. The game never waits for the network.
- Sign-in is Google only, through `signInWithOAuth`. No passwords, no forms, no mail server.
- `platform/cloud.js` is the only file that knows Supabase. Swapping the server touches nothing else. `core` and `content` never import it.
- `platform/sync.js` decides what to upload and how to merge. The pure part (merge collections, choose a run) belongs in functions without browser APIs.

## Sync rules

- Recruits: merge the local and cloud sets. A recruit is never lost.
- Run in progress: if local and cloud differ, ask the player which to continue.
- Local always saves first, instantly. The cloud upload happens when each room is cleared.
- On first sign-in, what the player already had locally is uploaded. They never start from zero.
- Volume and controls stay local to each device.
- Save the run right before the sign-in redirect, because the browser leaves the game and comes back.

## Security

- Only the `sb_publishable_...` key goes in the browser, through `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Never use or write an `sb_secret_...` key, and never the old `anon` key.
- `.env.local` stays out of Git.
- New tables need explicit `grant` statements, and every table needs row-level security with policies for `authenticated` only.
- No leaderboard: the game runs in the browser, so collections can be forged until a server validates runs.
- Email, name and photo from Google are personal data (GDPR). Do not copy them into game tables. Provide a privacy page and an account deletion button using `delete_account()`.

## Check

1. Signing in twice or from two browsers never duplicates or drops a recruit.
2. Two different runs trigger the choice instead of overwriting.
3. Playing offline still works, and changes upload later.
4. Run `npm run lint`. Add a new dependency (`@supabase/supabase-js`) only after asking.
