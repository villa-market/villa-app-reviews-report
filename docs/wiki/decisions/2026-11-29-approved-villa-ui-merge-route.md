# Record the approved Villa UI merge route

Date: 2026-11-29

## What and why

Villa's merge policy requires an approved script so a UI merge follows the repository's design checks. The repository's agent instructions now point readers to that rule.

## Decision

The Villa maintainers chose the approved script route instead of direct CLI or API merges. A short pointer keeps the instructions close to where agents start without duplicating the design-governance process.

## Knowledge and impact

The [Villa design-approval rule](../../rules/villa-design-approval.md) covers the merge route. This change documents the route only. It does not add, remove, or run a merge mechanism.

## Verification

The pointer was absent on the base. The change adds one pointer with a valid relative target, changes only Markdown documents, and passes `git diff --cached --check`.
