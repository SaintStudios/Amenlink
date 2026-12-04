# amen website

This is the amen website repository, named SaintStudios/Amenlink on GitHub. GitHub Pages serves the main branch at https://amen-app.com/. The deployment stays static: no runtime packages, account service, translation API or build service is needed.

## App Store redirect design

The main redirect page follows the app's DESIGN.md: system sans typography, neutral light/dark page and card surfaces, subtle separators, 20-pixel action corners and growing controls with a 52-pixel minimum height. Status and availability labels are quiet text; instructions use plain numbered rows. Its name is “Amen - Bible Chat”, translated into all six app languages.

Inside TikTok, the page only shows the icon, a small quiet store marker under it (Apple icon and “App Store” on Apple devices, Google Play icon and “Google Play” on Android), the external-browser explanation, two menu instructions and the arrow pointing to the browser menu. Download and copy buttons, availability labels and footer links are hidden, and no App Store navigation is attempted. TikTok detection takes precedence over device routing, including on Android. Opening the same URL in an external iOS browser shows the localized App Store loading state and makes one delayed HTTPS handoff; macOS retains its immediate handoff.

The Android app is live on Google Play at https://play.google.com/store/apps/details?id=app.amen.android. An external Android browser shows the localized Google Play loading state and makes one delayed HTTPS handoff to that listing, with an “Open Google Play” retry link. Android inside Instagram or Facebook shows the open-in-browser steps with the Google Play button and Chrome wording, and does not navigate by itself. Android inside TikTok keeps the browser tutorial, with text that names Google Play and Chrome. Other desktops show both store buttons. No custom scheme (`market:`, `intent:`) is used.

The older `/appstore_blocked.html` URL forwards to this same localized, platform-aware flow, preserving query parameters and the URL fragment. This avoids leaving Safari on stale blocked-browser instructions after the handoff. With JavaScript disabled, that URL retains English browser instructions and the main page retains its English download fallback.

## Legal pages

The app privacy policy, terms, support and legal information are fully rendered in English, German, Spanish, French, Italian and Swedish. Content is in content/<language>.json. Support reuses the relevant translated sections so its explanations cannot diverge from the policies. Legal HTML is generated and committed; edit the JSON sources and run:

    node scripts/build-legal.mjs

Validate with:

    node scripts/build-legal.mjs --check
    node tests/landing-page.test.mjs
    node tests/legal-pages.test.mjs
    node tests/not-found.test.mjs

To compare with a local amen app checkout:

    node tests/legal-pages.test.mjs --app-languages="/absolute/path/to/AMEN/AMEN/Services/LocalizationManager.swift"

CI checks translation structure, paragraph links, generated files, internal links, metadata, fallback behavior, restricted-storage behavior and existing App Store routing. It also checks sentence capitalization, app-only privacy scope, support email, recipient categories and official Apple references. Shared CSS and JavaScript URLs include content hashes to prevent stale cached assets after an update. Updating content or assets without regenerating the HTML fails the check.

## iOS and Android versions

Every legal page (privacy, terms, support, legal information, account deletion) has an iOS and an Android URL in all six languages, for example `/legal/<language>/android/privacy/` and `/legal/<language>/ios/terms/`.

The iOS text is the existing shared text. The Android text lives under `android` in each content file: a section with only an `id` reuses the iOS section, a section with paragraphs replaces it or adds an Android-only one. Support and legal information repeat sections of the same platform's privacy policy and terms.

- The footer of every page holds the platform switch (Apple and Android icons) and the language menu. Links on a page stay on its platform and language.
- An explicit `/ios/` or `/android/` URL always shows that platform, whatever the device.
- Shared URLs (`/legal/<language>/privacy/`, `/privacy/`, `/datenschutz/`, `/agb/` and the other older routes) still work. `?platform=android` or `?platform=ios` selects a platform; otherwise an Android phone opens the Android URL and an iPhone or iPad the iOS URL. A desktop stays on the shared URL, which shows the iOS text, an iOS label under the introduction and the footer switch.
- The choice is made in the browser from the URL and device and is never stored, so cached pages and shared links cannot carry the wrong platform.

## Language behavior and compatibility

- Automatic entry pages read the browser’s primary language. Region never overrides that language. An unsupported primary language falls back to English even if a later preference is supported, matching the app.
- ?lang=de, for example, selects German. Invalid language values fall back to English.
- Explicit /legal/de/privacy/ links preserve that language regardless of browser preferences. Navigation among documents preserves the selection. Language links also preserve the current section. All public navigation, canonical metadata and language links use clean directory URLs.
- Pages contain all text before JavaScript runs. With JavaScript unavailable, automatic entry pages show complete English documents and all six explicit language links still work.
- The site does not store language preferences in cookies or browser storage. No translation request, external font, analytics SDK or advertising pixel is added.
- The footer holds the brand, the platform switch and a compact language menu that opens upward. The language menu and contents list start collapsed and remain usable without JavaScript.
- /privacy, /terms, /datenschutz, /nutzungsbedingungen and /agb, their .html versions and trailing-slash versions remain supported. /support, /imprint and /impressum work the same way.
- Older localized .html URLs redirect in the browser to the corresponding clean URL, preserving the selected language and section. They still contain the full document when JavaScript is unavailable.
- The iOS source uses the same localized amen-app.com clean privacy and terms URLs through AppLegalLinks, including Profile → Legal and Contact, onboarding privacy and the deletion-offer paywall privacy link. Installed app versions and App Store metadata are separate from source changes. This repository cannot redirect the older amenbible.app or amen-ai.com domains.

## Document design

The legal document layout follows the app's DESIGN.md: system type, neutral light/dark surfaces, restrained bright teal, and a maximum 680-pixel reading column with 24-pixel side insets. Headings are compact and the contents list is an inline disclosure. The footer language menu uses native details/summary and 44-pixel targets. The print stylesheet removes navigation and keeps a plain document layout.

## Missing pages

GitHub Pages serves the generated root `404.html` for unknown URLs, including nested paths. The page keeps the requested URL and its real HTTP 404 response. A centered 404 with dark digits and a teal zero uses the app's neutral surfaces, inspired by the compositions in [404s.design](https://www.404s.design/sites/hexful). Below the clear home action, a localized reflection inspired by Luke 15:4 preserves the Christian character of the page. The illustration contains only the 404 digits, and the layout is static. `/404/` provides a clean preview; direct preview filenames redirect there.

The error page uses the browser's primary language or an explicit `?lang=` selection, supports all six app languages, and falls back to complete English content if JavaScript is unavailable. Legal links follow the selected language. The compact footer selector changes language on the same URL; it uses no cookies, storage or external translation service. Its copy lives under `notFound` in the existing content files and is regenerated with the legal pages.

## Local preview

From this directory:

    python3 -m http.server 8765 --bind 127.0.0.1

Then open http://127.0.0.1:8765/privacy/ or an explicit language page. Production deployment uses the committed HTML directly; .nojekyll prevents unrelated template processing.

## Legal review and implementation limits

See docs/legal-review.md. The public copy uses amen branding and support email, describes infrastructure by recipient category, and covers app processing. It includes links to Apple's terms, license, privacy, cancellation and refund guidance, plus Google privacy information. AI services are described by recipient category only, without provider or model names, and the pages have no key points box. The compatibility /imprint and /impressum routes now show general legal information, not an operator disclosure.

These are substantial original drafts grounded in app source and official references, not a certification of legal compliance. Operator identity was removed at the user's request and remains an unresolved legal disclosure requirement. A privacy notice cannot create an absent consent flow, change provider eligibility rules or verify production configuration. Passing website checks does not establish those conditions.
