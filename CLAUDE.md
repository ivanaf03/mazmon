# Mazmon

Room-based roguelite in the style of Binding of Isaac, in JavaScript, Phaser 4 and Vite. Single player, in the browser, personal project. Current version: Beta 1.0 (phase 14 done). Design reference: `docs/guide.md`. Procedures: `.claude/skills`.

## Layers

- src/core: pure rules. Imports no Phaser, content, game or browser APIs. core/meta holds the coin wallet and the capsule machine.
- src/content: data only, validated with zod.
- src/game: Phaser. Draws the state and calls core.
- src/platform: local save, Supabase, controls and sound.
- src/app: startup and wiring.

Imports go one way, enforced by `eslint.config.js`: app imports all, game imports platform and core, platform imports core, core and content import no other layer. Content reaches game and platform as arguments handed over by app.

## Commands

- `npm run dev`: dev server. `npm run build`: production build. `npm run lint`: ESLint.

## Rules

- JavaScript with ES modules. No TypeScript.
- Code, docs and skills in English. Text the player sees in Spanish.
- No comments in the code.
- Phaser 4, not 3. Before writing any Phaser code, in any file, load the official skill for the topic. The topic map is in the `phaser-project` skill.
- Randomness only through core/random. Never Math.random.
- Balance numbers go in src/content/balance.js. Colors, depths and the three durations (120, 250 and 500 ms) go in src/game/ui/theme.js. The only other animation timings are the capsule pull steps in `balance.capsule.steps`.
- Small effects (hits, defeats, healing, statuses, doors, rewards, dust, trails) come from src/game/effects/effectKit.js.
- Every new resource is recorded in public/assets/CREDITS.md.
- The game never waits for the network. Accounts are optional.

## How to work

- Do only what is asked. If a design decision is missing, ask.
- On a new phase or a change across several files, show a short plan before changing anything.
- Load `clean-code` before writing or changing code. Reread the diff before finishing.
- ESLint is required: run npm run lint before finishing. Automated tests are off for now: do not write or run them unless asked. Where the guide says "Key check", use a throwaway script in tools/ or verify by hand.
- I know programming and architecture, but not Phaser. When you use something new from Phaser, explain it in two sentences in the chat.
- Skills in .claude/skills are the only source of truth for procedures. If a skill and the guide disagree, fix the skill.

## Saving tokens

- `docs/guide.md` is about 1100 lines. Never read it whole: grep its headings and read only the current phase (`### Phase N`) and the sections it links.
- Load a skill only when its topic applies to the task.
- Search with Grep and Glob before reading. Read big files by line range.
- Do not reread a file you just edited or a file already in the conversation.
