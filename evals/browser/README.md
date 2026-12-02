# Browser-based visual and interaction checks

The Playwright starter captures screenshots, checks for horizontal overflow, and exercises a configurable menu interaction (keyboard activation, Escape, and pointer). Default viewport sizes are 360, 768, and 1440 CSS pixels. Screenshots are evidence for human review—not visual-regression comparisons, accessibility certification, or a quality score. The local fixture only proves the harness runs; it does not evaluate this repository's product design.

## Run the included fixture

From the repository root:

```sh
npm ci
npx playwright install chromium
npm run test:browser
```

The screenshots, traces, and other test output are written under `test-results/browser/`.

## Run against a project URL

Start your app yourself, then pass a local or staging URL you control. The URL may include a route; the runner uses it unless `--path` overrides it:

```sh
npm run test:browser:target -- https://staging.example.com/about
npm run test:browser:target -- http://127.0.0.1:3000 --viewports 320x800,390x844,1280x900
```

A viewport entry may be a width (height defaults to 900) or `WIDTHxHEIGHT`. Width must be 240–7680 CSS pixels and height 320–4320. Duplicate or malformed entries fail before Playwright starts. Defaults remain 360×800, 768×1024, and 1440×900. The target must be reachable from this machine and use HTTP or HTTPS.

By default, the suite expects a menu button that starts collapsed, controls a hidden panel through `aria-controls`, changes `aria-expanded`, opens with Enter and pointer activation, and closes with Escape. Pass selectors for equivalent controls, or use visual-only mode when the target has no menu:

```sh
npm run test:browser:target -- --url http://127.0.0.1:3000 --path / --menu-toggle 'button[aria-controls="site-menu"]' --menu-panel '#site-menu'
npm run test:browser:target -- https://staging.example.com --visual-only
```

## Evidence probes

The included fixture opts in to four scoped probes, which log the measured candidates in test output:

- Interactive targets whose rendered width or height is below 24 CSS pixels.
- Buttons or other marked controls without a detectable accessible name from common labels or text.
- Whether marked controls are reached by Tab and whether their focused state has a visible outline or shadow.
- Whether a marked animation responds to `prefers-reduced-motion: reduce` with a near-zero duration and one iteration.

These checks exercise measurement and reporting against deliberate fixture examples. They are not a comprehensive WCAG 2.2 audit, they do not interpret WCAG exceptions, and passing them does not establish that a real site is accessible. Generic target sites skip fixture-only probes unless they opt in with `data-eval-a11y-fixture` and provide the corresponding `data-eval-*` markers.

## Optional product-site regression checks

`site.spec.mjs` can check this repository's deployed/source site interactions without changing the default fixture suite. Serve the repository from `/workspace` (or another parent that exposes the `kill-ai-slop/` path), then run:

```sh
EVAL_BASE_URL=http://127.0.0.1:8000 EVAL_SITE_CHECKS=1 EVAL_SITE_PREFIX=/kill-ai-slop npm run test:browser
```

These opt-in checks exercise the language switch, install command builder, lint demo, mobile menu keyboard behavior, 404 page, release link, and narrow/desktop overflow. Setting `EVAL_SITE_CHECKS=1` selects this product-site suite only, so the generic fixture checks are not run against the repository site URL. They do not contact external links or make submissions.

The runner accepts `--viewports` and the `EVAL_VIEWPORTS` environment variable. It also supports `EVAL_BASE_URL`, `EVAL_PATH`, `EVAL_MENU_TOGGLE`, and `EVAL_MENU_PANEL`. To pass additional Playwright options, put them after a second `--`, for example:

```sh
npm run test:browser:target -- https://staging.example.com --visual-only --viewports 360,768x1024,1440x900 -- --headed
```

The tests do not log in, submit forms, follow external links, or inspect other routes. Add only the routes and state transitions you intend to test. Review each viewport screenshot yourself; passing overflow and fixture checks does not establish that a layout is usable or visually successful. Add real project-specific tests and fixtures before treating this starter as a regression suite for your app.

---

[Release notes (v0.2.0)](https://github.com/dikaofcx/kill-ai-slop/blob/main/CHANGELOG.md)
