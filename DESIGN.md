# Design System: Gate Rush

## Product Identity
- **Product:** Gate Rush — a browser arcade game.
- **User:** Nathan and anyone who opens the link.
- **Core action:** Steer through the next gate without losing shields.
- **Visual direction:** fast, neon, arcade-clean.

## Color Tokens
- Background: `#05070d`
- Surface: `#0b1220`
- Border: `#1e2b3d`
- Text primary: `#e8f4ff`
- Text secondary: `#8ea4bd`
- Accent cyan: `#4cc9f0`
- Accent lime: `#b8ff5c`
- Accent magenta: `#ff4fd8`
- Danger: `#ff5470`

## Typography
- Family: system sans + system monospace.
- Scale: 11, 12, 14, 18, 28, 44, 64 px.
- Weights: 500, 600, 700.
- Numbers and labels use monospace.

## Layout
- Fullscreen canvas.
- HUD pinned top-left and top-right.
- Overlays centered.
- Controls hint pinned bottom.
- Touch targets minimum 44px.

## Surface Treatment
- Solid dark panels, 1px borders.
- No gradients, no glassmorphism, no blur.
- Game world uses fog and emissive-looking basic materials for depth.

## Motion
- Game loop uses delta time and capped pixel ratio.
- UI transitions: 150ms ease-out, opacity/transform only.
- Reduced motion: reduce particles and disable screen shake.

## Anti-Patterns
- No menus stacked with decorative cards.
- No fake stats.
- No loading screens.
- No clutch UI.
