# Changelog

## v0.2.0 — humanizer and stricter UI review

This update ships a prose humanizer, eight text/UI review rules, and the matching guidance. All new checks remain advisory by default:

- `kill-ai-slop humanize [paths...]` reviews product copy, README files, changelogs, and UI strings for leaked chatbot framing, hollow openers, significance inflation, generic vocabulary, rhetorical formulas, unsourced proof claims, vague CTAs, artificial urgency, and stacked em-dashes. It also reports descriptive rhythm signals: uniform sentence length and repeated sentence starters.
- Humanizer input can come from files, `--text`, or stdin (`--file -`); output is text, JSON, or Markdown. `--lang auto|en|id`, `--strict`, `--max-findings N`, and existing suppression comments are supported. The report is a review aid, not an AI-authorship score or a promise that edited copy is good.
- Eight new advisory lint rules: `humanizer-cliche`, `generic-cta`, `dark-pattern-urgency`, `clickable-div`, `transition-all`, `viewport-height-lock`, `z-index-escalation`, and `important-override`. The built-in rule count grows from 24 to 32.
- `zIndexMax` and `importantRepeat` can be configured in `.killslop.json`. Every rule still defaults to `warn`; projects opt into gates through explicit severity, `--strict`, or `--max-warnings`.
- The copy skill now includes a humanizer pattern reference covering 12 recurring problems, microcopy templates, before/after examples, and a four-point post-edit check.
- Evaluation coverage grows to 25 manual behavior cases, including humanizer rewriting without invented facts, semantic action controls with descriptive CTAs, and mobile urgency/viewport constraints. These cases are not executed by `npm run check`; it validates structure, IDs, tags, and skill mapping only.
- CLI help, repository guides, rule tables, site content, and adapter metadata are synchronized to `0.2.0`. The humanizer does not rewrite files automatically and there is still no `--fix` mode.

This is a repository/version update only. It does not publish the package or a public release, create a Git tag, or claim that every adapter has been tested against every client version.

## v0.1.2 — repository update

This update adds review evidence, not automatic design verdicts:

- Contrast checks accept a pair directly or a JSON palette file; JSON may define reusable color tokens and named pairs, and `--all-pairs` evaluates each ordered token combination.
- Palette input can come from standard input. Text, JSON, and CSV output include per-pair results and an overall pass/fail summary.
- Select normal-text AA, large-text AA, or non-text contrast thresholds, or choose a bounded custom minimum ratio. Translucent foregrounds are composited over their stated background; translucent backgrounds require an explicit opaque `--composite-on` canvas.
- Browser evaluation accepts custom viewport widths/heights and adds fixture-based evidence checks for targets smaller than 24 CSS pixels, accessible names, keyboard-reached visible focus, and reduced-motion behavior.
- The browser probes remain scoped checks: they do not certify WCAG conformance, evaluate aesthetics, or prove that an arbitrary site is usable.
- Repository guides, skills, examples, and site pages now describe the same behavior. Package and adapter metadata is synchronized to `0.1.2`.

This is a repository/version update only. It does not publish the package, create a public release, or create a Git tag.
