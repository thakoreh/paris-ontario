# Paris Pulse design foundations

Paris Pulse is the town's morning edition, not a generic SaaS dashboard. Residents should see what has changed near them, what they should do, and when it was checked. Visitors should find useful places, events and services in the same recognizable interface. Preserve the bridge mark, warm paper, warm ink, river accent, Newsreader headlines and clearly attributed local information. Public posting is not enabled by this work.

## Design-system synthesis

| Reference | Applied here |
| --- | --- |
| [Apple HIG: layout](https://developer.apple.com/design/human-interface-guidelines/layout), [typography](https://developer.apple.com/design/human-interface-guidelines/typography), [accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) | Primary information first, consistent alignment, familiar navigation, visible state, readable/scalable type, generous touch targets, safe areas. |
| [Microsoft Fluent 2: layout](https://fluent2.microsoft.design/layout) | One four-CSS-pixel spacing foundation, named tokens, proximity for related information. |
| [Ant Design: grid](https://ant.design/components/grid/) | 24-column-equivalent spans for content/rail and card groups; use CSS Grid fractional tracks (16/8, 15/9, 12/12, 8/8/8, 6/6/6/6 rather than importing another component library). |
| [Material 3: canonical layouts](https://m3.material.io/foundations/layout/canonical-layouts), [Android adaptive layout guidance](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) | Feed, list/detail and supporting-rail patterns respond to available width rather than device identity. Collapse panes without hiding useful content. |
| [Atlassian: spacing](https://atlassian.design/foundations/spacing) | 8px rhythm for major groups within the same 4px base; surrounding sections have more whitespace than related items. |
| [IBM Carbon: spacing](https://www.carbondesignsystem.com/building-blocks/foundations/spacing/overview) | Semantic spacing and repeatable keylines across cards, forms and utilities. |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Aim for AA: contrast, visible keyboard focus, labels, meaningful names, reflow and non-colour-only status. Automated tests do not establish full conformance. |

## Token contract

The only shared spacing implementation is `src/app/design-tokens.css`. At the default 16px root: 4px = .25rem; use 8px for icon/copy and clustered items, 12–16px within a module, 20–24px for related module groups, 32–48px for large sections. Larger values are for whole-page layout and fixed navigation clearance. Negative spacing is exceptional (existing joined/map edges), and uses the same scale. Responsive clamp endpoints use this scale; fluid viewport interpolation, safe-area insets, structural widths, map dimensions and optical border/underline/divider widths are not a second spacing scale. Use the named palette/radius/type tokens, not one-off colour clones. Existing `--paper`, `--ink`, `--muted` and related aliases resolve to the same foundation.

- **Surfaces:** paper for the whole edition; card/white for a focused task; tinted paper for a related block; restrained accent for action and red for priority/active marker. Borders separate information; form controls use a stronger boundary. Do not encode an alert, selected state or coverage only through colour.
- **Typography:** Inter for body and controls, Libre Franklin for concise navigation/labels, Newsreader for the edition nameplate and title-led editorial content. Sizes 12/14/16/18/20/24/28/32/36/40/48/56px expressed in rem. Body default 16px; labels/meta 12px minimum in normal UI; controls typically 14px with input text 16px; heading scale follows semantic level with editorial variants. Use normal sentence case for compact navigation; tracked uppercase is reserved for short edition labels. Long copy wraps and reading columns limit measure to 65–70ch.
- **Controls:** 44px minimum for standalone actions and navigation, 48px comfortable targets. Inline links within sentences do not become 44px-high blocks; custom checkbox/switch visuals are smaller inside a full-height label target. One strongly visible focus ring, 4px offset; don't hide focus behind fixed navigation.
- **Cards:** 12px surface radius, 8px controls, 4px small furniture. Keep titles and summaries separated. Sparse editorial story lists may intentionally use simple rules instead of surfaces.
- **Layout:** header, area bar, page content and footer share a 72rem maximum and 16–40px responsive gutters. Reading pages are limited to 50rem and use shorter prose lines. Single-column content when compact; responsive two-/three-/four-up grids where their content fits. Five main destinations remain identical between desktop and compact navigation; at <=959px use the bottom navigation before the nameplate collides. Do not change source or DOM reading order to achieve a responsive grid. Footer/focus clearance accounts for the bottom bar and device safe-area.
- **Motion:** respect reduced motion. No automatic scrolling/carousels that remove user's control.

## Component coverage

All 14 pre-existing authored stylesheet files were migrated to the shared spacing/type/radius/palette foundation, including the shell, resident edition, Today, Roads, Events, Explore, resident and resource guides, notice/detail and sharing, neighbourhood feed, setup/profile, login and account screens, notification controls, editorial/admin views, private contribution forms and community. The shared pattern layer in `src/app/design-system.css` aligns the shell, links, standalone controls and responsive grids. Leaflet-rendered map internals, native controls/third-party styles, OG image rendering, and category-specific tints are deliberate exceptions; do not redesign them blindly.

## Review before shipping

- At 320, 390, 768 and 1440 CSS px, verify navigation, headings, source labels, action text, error/empty/loading states and content that fits without page-level horizontal overflow. Inspect actual child bounds (a clipped wrapper isn't proof).
- Check keyboard Tab and skip navigation, interactive target size, text enlargement/reflow and contrast. Keep original sources, timestamps, coverage and uncertainty visible. Inspect the major page templates in the browser; run the existing local fixture flows and accessibility checks.
- Test the local demo/fixture only for authenticated/admin/form flows. No production writes, public posting, real notification sending or personal location changes. A separately authorized hosted sign-in test is needed before claiming account behavior on a deployed preview.
- Run lint, TypeScript, unit, production build and CI. The deployed preview is a separate gate from a successful build. Do not merge a draft without approval.
