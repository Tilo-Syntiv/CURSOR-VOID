---
name: escalate
description: Hand the current problem to Gemini Helium right now, without waiting for the automatic triggers.
disable-model-invocation: true
icon: rocket
color: purple
---

# /escalate

The user wants a stronger model on this now.

1. Stop the current approach.
2. Write the handoff described in the `escalate-to-helium` rule: goal, exact current error, each attempt so far, relevant files. Include any text the user typed after `/escalate` as extra context.
3. Call the `deep-fixer` subagent with that handoff.
4. Apply its fix plan with normal edits and run the check it names.
5. Report in one line what Helium found and whether the check passed.

If the call is refused because the $50 monthly ceiling is reached, say so in one line and show the handoff; don't retry.
