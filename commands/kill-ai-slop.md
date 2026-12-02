---
description: Lint a path for AI slop with killslop, then restyle what it finds
argument-hint: "[path]"
---

Run the killslop linter on `$ARGUMENTS` (use `.` if empty):

```
node "${CLAUDE_PLUGIN_ROOT}/cli/index.mjs" lint $ARGUMENTS
node "${CLAUDE_PLUGIN_ROOT}/cli/index.mjs" humanize $ARGUMENTS
```

Then follow the `kill-ai-slop` skill: group the findings by section, choose design tokens once, fix each finding without changing content structure or inventing claims, re-run the linter and humanizer until resolved, and report each change with a one-line reason.

---

[Release notes (v0.2.0)](https://github.com/dikaofcx/kill-ai-slop/blob/main/CHANGELOG.md)
