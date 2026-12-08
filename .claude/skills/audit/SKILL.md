---
name: audit
description: Audit a whole package (not a diff) for host/native-control divergences — wrong submitted value, invalid forms that submit, stale form owner or radio group, state lost after events — with a reviewer that reproduces each suspicion in the browser. Use when the user runs /audit <package>, asks for an audit of a component, or wants to find pre-existing bugs that a diff review cannot see.
---

# Audit a package

`/review-changes` only sees what a diff touches. This audit reads one package whole, so it finds bugs in code nobody changed. It is expensive (one Opus subagent running browser probes): one package per run, and only when asked.

## 1. Pick the package

`$ARGUMENTS` is a package folder under `packages/` (e.g. `blk-input`, `blk-control`). If it is empty or does not exist, list `packages/` and ask. Several packages → one audit each, one after another, never in parallel (the probes share the browser runner).

## 2. Start from green

Run `npx lerna run test --scope @blockquote-playground/<pkg> -- --run`. If it fails, report the raw failure and stop: probes on a red suite prove nothing.

Check `git status --short`: if a `zz-audit-*` file is already there, stop and ask the user (left over from a previous run).

## 3. Launch the auditor

One Agent call, `subagent_type: forms-auditor`, with only:

```
Package: packages/<pkg>
Already known / out of scope (optional): <findings the user already has, so they are not reported again>
```

Do not paste code, the conversation or your own suspicions: its independence is the point.

## 4. Arbitrate

- Run `git status --short` and delete any `zz-audit-*` the auditor left behind.
- For every reproduced finding, read the cited `file:line` and the scenario. If anything is unclear, re-run the probe yourself (same pattern: a `test/zz-audit-*.test.ts` that throws `Error('RES …')`, run with `npx vitest --run <file> --coverage.enabled=false` from the package directory, then delete it).
- Classify: **Fix** (reproduced and contradicts an invariant or what the form submits), **Defer** (real, rare or cosmetic), **Accepted** (matches an accepted decision in `AGENTS.md` — the auditor should not have reported it; note it), **Noise** (does not reproduce for you).

Show the user one table: finding, observed result, classification, why. **Do not fix anything until the user chooses.**

## 5. After fixing

For each fix: write the regression test from the finding's "Test idea" first and see it fail, then fix, then run `npx lerna run test --stream --concurrency 1 --since origin/main -- --run` (dependents included). Do not re-run the audit on the same package to verify a fix.

## 6. Log the run

Append one line to `.claude/review-log.md`, with `audit <pkg>` in the reviewers column:

```
| date | base | reviewers | findings | fix-now | noise | notes |
```

In notes, say how many probes ran and whether any finding was a known one. A run that reports only Accepted/Noise for a package that had real bugs means the auditor needs rewriting.
