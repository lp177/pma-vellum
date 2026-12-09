# Vellum theme for phpMyAdmin

A phpMyAdmin 5.2 theme with the Material "paper" look of [Vellum](https://github.com/lp177/vellum): app bar and
tabs, paper cards, underlined fields, paper checkboxes, radios and switches, icons in the color of their action (drop
in red, insert in green), and a dark scheme by default, with light and auto (the system's choice).

**[▶ Try the live demo](https://lp177.github.io/pma-vellum/demo/index.html)**: phpMyAdmin with the theme, in your
browser, nothing to install. Or [download vellum.zip](https://lp177.github.io/pma-vellum/vellum.zip), or read the
[landing page](https://lp177.github.io/pma-vellum/), whose before/after divider follows your pointer or your finger.

[![The same phpMyAdmin page split by a divider: the default theme, pmahomme, on the left, Vellum's dark scheme on the right. Opens the interactive comparison](docs/img/before-after.webp)](https://lp177.github.io/pma-vellum/#compare)

Readable, not only dark: a script measures the contrast of every text on about 55 pages and the main dialogs, in both
schemes, against WCAG AA (4.5:1). Submitted to phpMyAdmin's official theme catalog
([phpmyadmin/themes#121](https://github.com/phpmyadmin/themes/pull/121)).

It has two parts:

- **The theme** (`dist/vellum/`): CSS only, like any phpMyAdmin theme. It works alone.
- **The enhancer** (optional, `enhancer/config.header.inc.php`): a phpMyAdmin custom header that loads
  `themes/vellum/js/vellum-pma.js`. It adds the ink ripples (pointer and keyboard), a dark/light/auto switch in the
  app bar (kept in the browser's localStorage) and keeps sticky table headers under the app bar. It does nothing
  when another theme is selected.

phpMyAdmin themes cannot change the HTML templates: the theme restyles phpMyAdmin's own markup.

## Build

```sh
npm ci
npm run build                       # → dist/vellum/, dark by default
DEFAULT_SCHEME=auto npm run build   # follows the system's choice by default
```

`theme/scss/` holds the sources: `bootstrap.scss` (Bootstrap 5.3.8, the version phpMyAdmin 5.2.3 uses),
`pma.scss` (the upstream phpMyAdmin 5.2.3 "bootstrap" theme, unchanged, in `upstream/`) and `vellum.scss` (Vellum
tokens and the Vellum look). `scripts/recolor.mjs` replaces the upstream rules' literal colors with Vellum tokens,
so that every upstream rule follows the light, dark and custom Vellum themes.

## Install

1. Copy `dist/vellum/` (or the folder of [vellum.zip](https://lp177.github.io/pma-vellum/vellum.zip)) to phpMyAdmin's
   `themes/vellum/` (official Docker image: `/var/www/html/themes/vellum`).
2. Optional, the enhancer: copy `enhancer/config.header.inc.php` to phpMyAdmin's root folder
   (Docker image: `/var/www/html/config.header.inc.php`).
3. Select "Vellum" on the home page, or set `$cfg['ThemeDefault'] = 'vellum';`.

`theme.json` declares `"supports": ["5.2"]`: phpMyAdmin lists a theme only for the versions it declares, and stops
with an error when `ThemeDefault` names a theme it does not list. Pin the image to `phpmyadmin:5.2`, not `latest`.

To move the users who already chose another theme: `$cfg['ThemePerServer'] = true;` renames the theme cookie
(`pma_theme-<server>`), so every browser forgets its old choice once; with a phpMyAdmin configuration storage, also
remove `ThemeDefault` from the users' preferences (`pma__userconfig.config_data`).

## Preview

```sh
npm run build
preview/preview.sh up          # phpMyAdmin 5.2.3 + MariaDB with sample data, http://127.0.0.1:8099/
node preview/shot.mjs          # screenshots in preview/shots/ (--dark, --mobile, --press=selector, --click=selector)
PMA_AUTH=cookie preview/preview.sh up   # the login page; root password in preview/.db-password
USER_CONFIG=path/config.user.inc.php preview/preview.sh up   # another phpMyAdmin config
preview/preview.sh down
```

The preview mounts `dist/vellum/` and the enhancer: rebuild and reload the page.

## Demo site

`docs/` is the GitHub Pages site (Settings → Pages → deploy from the branch `main`, folder `/docs`): a landing page on
Vellum, and `docs/demo/`, pages of the preview frozen without phpMyAdmin's scripts, with the theme and the enhancer.
The links between the demo pages work; the other links and the forms show a note. To regenerate it after a change:

```sh
npm run build
preview/preview.sh up && npm run demo                           # pages, screenshots, docs/vellum.zip
PMA_AUTH=cookie preview/preview.sh up && npm run demo -- login  # the login page
preview/preview.sh down
```

## Known limits

- Only phpMyAdmin 5.2 is supported. phpMyAdmin 6.0 (not released yet) adds color modes to `theme.json` and a CSS
  variable for the navigation width; it will need its own pass.
- The relation designer and the GIS view keep most of their upstream look; charts follow the scheme since 0.1.3.
- On phones phpMyAdmin opens the navigation panel full width; the arrow at its top right hides it.
- The right-to-left CSS (`theme.rtl.css`) is generated but not yet checked.
