---
name: clean-code
description: Clean-code rules for this JavaScript project. Use whenever you write, refactor or review code in src or tools.
---

## Names and size

- Names that explain intent. No abbreviations.
- A function does one thing. Over 25 lines, split it.
- A file has one responsibility. Over 200 lines, consider splitting it.
- At most three parameters. With more, use an object.

## No comments

- Do not write comments or JSDoc.
- If something needs explaining, rename it or extract a function.
- Explanations go in the chat.

## Style

- `const` by default, `===` always, ES modules.
- Early return instead of nested ifs.
- No magic numbers: they go in `balance.js` or in a named constant.
- `core` never mutates its arguments: it returns new objects.
- Composition over inheritance. The only accepted inheritance is what Phaser requires.
- Data errors fail at startup, naming the file and the field.
- Randomness only through `core/random`. Never `Math.random`.
- Code and identifiers in English. Text the player sees in Spanish.

## Don't get ahead of yourself

- Do not create abstractions for a single case. Wait for the third.
- Do not add dependencies without asking.
- Leave no dead code and no TODO.

## When done

1. Reread the change and look for duplicates and weak names.
2. Check it respects the layers in `CLAUDE.md`.
3. Run `npm run lint`. The project has no automated tests: never write or run them. Verify by hand or with a throwaway script that is deleted afterwards.
