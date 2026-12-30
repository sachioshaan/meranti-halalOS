# Component specifications — Modern Light

| Component | Spec | States |
|---|---|---|
| Primary button `.btn.primary` | 40 px high, 0 16 px padding, radius 8, brand green fill, white 600 text | hover darker green; focus 2 px ring; disabled neutral fill + #7b8a82 text, not-allowed cursor |
| Secondary button `.btn` | 40 px, white, 1 px `--neutral-300` border, ink 500 text | hover subtle fill; focus ring; disabled as above |
| Small button `.btn.small` / table buttons | 32 px, 13 px text | same |
| Destructive `.btn.danger` | white, danger border/text | hover danger bg |
| Icon button `.ml-collapse` | 32 × 32, bordered, aria-label + title | hover, focus |
| Text/select/date input | 40 px, radius 8, 1 px `--neutral-300`, 14 px | hover darker border; focus green border + 3 px soft ring; disabled |
| Textarea | min 96 px | as inputs |
| Checkbox / radio | 16 px, accent brand green | native focus |
| Label | 13/500 above the field; `.field` gap 6, 16 px below | — |
| Status `.pill` / `.mx-valid` | 22 px, radius 6, 12/500, dot + text (meaning never by colour only) | success / warning / danger / info / neutral |
| Tag `.e2-tag` | as status, white | — |
| Card `.card` | white, 1 px border, radius 12, 20 × 24 padding, no shadow; nested card = subtle fill, radius 8 | clickable cards (`.mx-kpi`, `.mx-itembtn`) get green border on hover |
| Table `.tablewrap .table` | bordered container radius 8; header 40 px, subtle fill, 12/600 secondary; rows 48 px, 13.5 px, divider lines | hover row tint; empty state row "No records"; horizontal scroll on overflow |
| Segmented tabs `.mx-reqtabs`, language switch | 2 px inset group, active = white chip with hairline | focus ring |
| Notice `.notice` | info family, radius 8, 13 px | warning/danger variants from existing classes |
| Demo controls `details.mx-persp` | dashed neutral border, transparent; opens to white | keyboard via summary |
| Modal | radius 16, overlay shadow, dimmed backdrop | focus handled by existing code |
| Toast | radius 8, overlay shadow, in `role=status` live region | — |
| Sidebar | 248 px, subtle neutral, 1 px right border; group 36 px with icon; child 32 px (44 px on phones); active child mint + pine 600 | hover tint; collapsed rail 68 px with icon-only buttons carrying aria-label/title |
| Top header | 64 px, sticky, translucent white, hairline bottom; breadcrumb left; organization chip, language, demo role (dashed amber "DEMO ROLE" control), avatar, sign out right | organization chip hidden < 1360 px (the demo-role control names the organization) |
| Page header | breadcrumb (top bar) + H1 + one-line subtitle; group eyebrow kept for assistive tech only | — |
