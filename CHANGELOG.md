# Changelog

## v0.1.2 — repository update

This update adds review evidence, not automatic design verdicts:

- Contrast checks accept a pair directly or a JSON palette file; JSON may define reusable color tokens and named pairs, and `--all-pairs` evaluates each ordered token combination.
- Palette input can come from standard input. Text, JSON, and CSV output include per-pair results and an overall pass/fail summary.
- Select normal-text AA, large-text AA, or non-text contrast thresholds, or choose a bounded custom minimum ratio. Translucent foregrounds are composited over their stated background; translucent backgrounds require an explicit opaque `--composite-on` canvas.
- Browser evaluation accepts custom viewport widths/heights and adds fixture-based evidence checks for targets smaller than 24 CSS pixels, accessible names, keyboard-reached visible focus, and reduced-motion behavior.
- The browser probes remain scoped checks: they do not certify WCAG conformance, evaluate aesthetics, or prove that an arbitrary site is usable.
- Repository guides, skills, examples, and site pages now describe the same behavior. Package and adapter metadata is synchronized to `0.1.2`.

This is a repository/version update only. It does not publish the package, create a public release, or create a Git tag.
