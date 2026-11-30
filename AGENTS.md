# eslint-config-lcb: agent guidelines

The shared ESLint config for FrontLobby projects, plus custom rules written in TypeScript under `lib/`.
See [`README.md`](README.md) for building, testing, and the rule options.

**A new `AGENTS.md` needs a `CLAUDE.md` beside it.** Claude Code loads `CLAUDE.md` and nothing else, so give the
new file a sibling containing only `@AGENTS.md`. Keep every rule in the `AGENTS.md`.

## Agent skills

Project skills live in [`.agents/skills/`](.agents/skills/). Read the matching one before working in its area.

| If you are changing… | Read first |
|----------------------|------------|
| A custom rule, or adding a helper function to one | [`eslint-rule-authoring`](.agents/skills/eslint-rule-authoring/SKILL.md) |

**When a change alters something a skill documents, update that skill in the same change.**

## Before finishing

- Run `npm test` and `npm run lint`. `npm run lint` also rebuilds `dist/`, which is committed and is what
  consumers load, so commit the rebuilt files with the source change.
