---
name: close-phase
description: Check whether a phase of the guide is really finished before moving to the next one.
argument-hint: [phase number]
disable-model-invocation: true
---

Phase: $ARGUMENTS

1. Read `docs/guide.md` and find the phase: goal, steps and "Done when".
2. Run `npm run lint` and `npm run build`. The project has no automated tests: never write or run them. Verify each **Key check** of the phase with a throwaway script that is deleted afterwards, or by hand, and report the result.
3. Check every step in the code. Mark done, partial or missing, with the file.
4. Look for imports that break the layers, `Math.random`, comments and loose balance numbers.
5. Check that new resources are in `public/assets/CREDITS.md`.
6. List what only the user can judge by playing.
7. Give a verdict: ready or not ready, and the three most important things to fix.

Do not fix anything or make a commit unless asked.
