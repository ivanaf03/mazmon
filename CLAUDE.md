# Mazmon

Room-based roguelite in the style of Binding of Isaac, in JavaScript, Phaser 4 and Vite. Single player, in the browser, personal project. Design reference: `docs/guide.md`. Procedures: `.claude/skills`.

## Layers

- src/core: pure rules. Imports no Phaser, content, game or browser APIs.
- src/content: data only, validated with zod.
- src/game: Phaser. Draws the state and calls core.
- src/platform: local save, Supabase, controls and sound.
- src/app: startup and wiring.

## Rules

- JavaScript with ES modules. No TypeScript.
- Code, docs and skills in English. Text the player sees in Spanish.
- No comments in the code.
- Phaser 4, not 3. When in doubt, check Phaser's official skills.
- Randomness only through core/random. Never Math.random.
- Balance numbers go in src/content/balance.js.
- Every new resource is recorded in public/assets/CREDITS.md.
- The game never waits for the network. Accounts are optional.

## How to work

- Do only what is asked. If a design decision is missing, ask.
- ESLint is required: run npm run lint before finishing. Automated tests are off for now: do not write or run them unless asked. Where the guide says "Key check", use a throwaway script in tools/ or verify by hand.
- I know programming and architecture, but not Phaser. When you use something new from Phaser, explain it in two sentences in the chat.
- Skills in .claude/skills are the only source of truth for procedures. If a skill and the guide disagree, fix the skill.
