---
name: explain
description: Explain JavaScript or Phaser code of the project to an engineer who does not know Phaser and has rusty JS.
argument-hint: [file, function or concept]
disable-model-invocation: true
allowed-tools: Read Grep Glob
---

Explain: $ARGUMENTS

- Do not change any file.
- Start with the problem it solves, in one sentence.
- Follow the real path: who calls it, what it does and what it triggers.
- Relate Phaser concepts to general ones: lifecycle, observer, object recycling.
- Only clarify JS syntax that does not exist in other languages.
- Point out one thing that would break if changed carelessly.
- End with a small change to try on their own.
