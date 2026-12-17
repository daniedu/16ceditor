---
name: website-ui
description: Use when working on the 16colourpreviewer website UI/UX. Encodes the chosen design direction (Rust-GUI visual language + clean editorial typography), the single-generator decision, and the file map.
---

# 16colourpreviewer website UI

## Product decision (locked)

- There is **one theme generator**: the tuned `recol` algorithm. The site no longer exposes an algorithm picker and no longer presents other extractors as choices.
- Generation must match the Rust app: same hue/saturation-preserving contrast tuning (foreground >= 9.5:1, all ANSI >= 4.5:1, base02 >= 3:1, selection text >= 4.5:1, accent >= 4.5:1 and distinct from foreground).
- If the Rust implementation changes, port the change here in the same commit.

## Visual contract

Match the Rust GUI, but keep the web typographic hierarchy clean and editorial:

- Wallpaper-derived backdrop (blurred, dimmed), translucent rounded panels, thin borders, soft shadows.
- Dark by default; light mode must remain first-class and pass the same contrast rules.
- Monospace for hex codes, terminal samples and data; a neutral sans for headings and prose.
- Accent comes from the generated scheme (`base0D`), never a fixed brand colour.
- Generous spacing, short labels, quiet chrome. One clear primary action per view.

## Real-usage previews (required)

Do not ship swatch-only previews. Show:

- terminal sample with foreground text, normal/bright/bold ANSI colours, background blocks, selection and accent button;
- contrast annotations next to the sample that fails, with a one-click fix;
- generated file/export preview rather than a bare download button.

## File map

- `src/app/page.tsx` — composition and state
- `src/app/globals.css` — tokens, layout primitives, animations
- `src/lib/imagePalette.ts` — extraction (single tuned algorithm)
- `src/lib/recol.ts`, `src/lib/recolAdjust.ts` — recol port and tuning
- `src/lib/mappings.ts`, `src/lib/formats.ts` — Stylix contract and exports
- `src/lib/color.ts` — colour math and WCAG
- `src/lib/presets.ts` — built-in schemes

## Workflow

Audit first (`ui-ux-audit`), then change layout/tokens, then interactions (`interaction-polish`), then previews (`theme-preview-design`). Verify with `pnpm build` and a visual check at narrow/wide widths.
