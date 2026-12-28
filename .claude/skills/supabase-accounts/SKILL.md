---
name: supabase-accounts
description: Optional Google accounts with Supabase: tables, row-level security, cloud.js, sync.js, merging collections, choosing between runs and deleting an account. Use when talking about accounts, sign-in, cloud saves, sync, Supabase or privacy.
argument-hint: [task: sql, cloud, sync, account scene, privacy]
---

Task: $ARGUMENTS

Design reference: `docs/guide.md`, "Accounts" (SQL, setup steps, security and privacy) and "Deployment" (environment variables). The SQL is only there: do not copy it elsewhere.

## Principles

- Accounts are optional to play and required to save. Without one, new progress lasts until the tab closes, and the menu warns. The game never waits for the network.
- Progress saved by the beta in `localStorage` is never deleted before it is in the cloud. It stays usable without an account.
- Sign-in is Google only, through `signInWithOAuth`. No passwords, no forms, no mail server.
- `platform/cloud.js` is the only file that knows Supabase. Swapping the server touches nothing else. `core` and `content` never import it.
- `platform/sync.js` decides what to upload and how to merge. The pure part (merge collections, choose a run) belongs in functions without browser APIs: `core/meta/merge.js` and `core/meta/runSync.js`.
- `platform/account.js` runs sign-in, sign-out and the sync queue. `platform/accountLink.js` remembers which account owns the browser. `platform/progressKeeper.js` moves progress between guest, account and backup.
- Guest progress lives in `sessionStorage`, on top of the beta progress of `localStorage`.
- Every cloud write is conditional on the last `updated_at` seen, so two browsers never overwrite each other. Only `Menu` replaces the run, and it asks when both changed.

## Sync rules

- Recruits: merge the local and cloud sets. A recruit is never lost.
- Coins, capsules and stats (`progress`): keep the higher record whole. Never add them or mix their fields.
- Run in progress: if local and cloud differ, ask the player which to continue.
- Local always saves first, instantly. The cloud upload follows `balance.cloud.uploadDelayMs` after the last save, and retries when offline.
- On first sign-in, what the player already had locally is uploaded, including the current guest session. They never start from zero.
- On sign-out, pending changes are uploaded first, then the browser goes back to zero.
- Volume and settings stay local to each device.
- The guest session survives the sign-in redirect because it lives in `sessionStorage`.

## Security

- Only the `sb_publishable_...` key goes in the browser, through `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Never use or write an `sb_secret_...` key, and never the old `anon` key.
- `.env.local` stays out of Git.
- New tables need explicit `grant` statements, and every table needs row-level security with policies for `authenticated` only.
- Ranking: the game runs in the browser, so times can be forged. It is only for friends. `rankings` has no grants: `platform/ranking.js` reaches it through the functions `set_nickname`, `submit_time` and `read_ranking`. It shows a nickname the player picks, never the Google name, and a failure there never blocks saving.
- Email, name and photo from Google are personal data (GDPR). Do not copy them into game tables. Provide a privacy page and an account deletion button using `delete_account()`.

## Check

1. Signing in twice or from two browsers never duplicates or drops a recruit.
2. Two different runs trigger the choice instead of overwriting.
3. Playing offline still works, and changes upload later.
4. A real beta save signs in and keeps every Pokémon, coin and stat.
5. Run `npm run lint`. The `@supabase/supabase-js` dependency is approved.
