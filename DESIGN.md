# ProofBoard design system

## Direction

Quiet technical confidence: dark, precise, evidence-led, and slightly warm. The interface should feel like a product a founder can trust, not a template demonstrating effects.

## Type

- Sans-serif is the primary voice.
- Mono is reserved for metadata, labels, counts, URLs, and source signals.
- Headings use one fluid scale with tight tracking; avoid arbitrary jumps between pages.
- Body copy stays at readable sizes and uses muted color only for supporting context.

## Layout

- Use one consistent content edge (`max-w-7xl` with responsive horizontal padding).
- Establish hierarchy through spacing and rules before adding cards.
- Use cards for real product objects: projects, repositories, applications, and analytics.
- Avoid card-inside-card decoration and page-wide grid backgrounds.

## Color

- Near-black background and dark panels establish focus.
- White is for primary content, muted gray for supporting copy, and blue only for actionable/verified signals.
- Keep accent color sparse so links and live states remain meaningful.

## Motion

- Animate state changes, navigation feedback, loading, and intentional entrance moments.
- Prefer opacity and transform; avoid animating blur, layout, or large painted surfaces.
- Hover effects are desktop-only. Touch must receive immediate press feedback.
- Keep entrance motion short and non-blocking; respect `prefers-reduced-motion`.

## Quality bar

- Test at 360px, 768px, 1024px, and desktop widths.
- Test cold loading and cached navigation separately.
- Check keyboard focus, contrast, target sizes, overflow, empty states, and long project names.
- Run `npx impeccable detect src/` before shipping UI changes.
