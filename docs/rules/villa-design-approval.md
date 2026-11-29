# Villa UI merge route

This page carries the merge-routing portion of the Villa design-approval rule.

Merge Villa UI repos only with `scripts/merge-main.py` (or the repo's approved merge script); never `gh pr merge` or the GitHub merge API.

This does not waive design approvals, reviews, or repository merge checks. If this repository has no approved merge script, leave the pull request open for the maintainer.
