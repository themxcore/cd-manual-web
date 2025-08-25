# Form UX, accessibility, and flat design checklist

This checklist helps verify that our forms meet UX and a11y goals across light/dark themes with a flat, no-rounded-corners design.

Keyboard navigation
- Tabbing moves focus in logical order (labels before inputs, grouped radios via fieldset/legend)
- Focus ring is clearly visible on all interactive elements (outline: 2px in accent color)
- Space/Enter activates radio/checkbox
- Enter on a text field triggers the form submit
- ESC and tabbing behave as expected in modals (if forms are inside modals)

Screen reader and ARIA
- Each input has a programmatically associated label (label[for] or form-floating label)
- aria-invalid is set to true on invalid fields; returns to false when valid
- Error messages are referenced via aria-describedby and are announced upon focus
- Radio groups are wrapped in a fieldset with a legend describing the question
- Error summary (role=alert, aria-live=polite) appears on submit when there are errors; links move focus to each invalid field

Validation behavior
- Required and type constraints use native HTML validation; client JS augments with:
  - live validation on input/blur
  - error summary generation on submit
  - first invalid field is focused and scrolled into view
- Error messages are hidden by default and shown only when a field is invalid (.was-validated or .is-invalid)

Visual design (flat, clean, no rounded corners)
- Wrapper .triotronik-form: no border-radius, no drop-shadow; subtle 1px border
- Inputs/selects/textarea: square edges, subtle borders, readable placeholder color
- Focus: no glow; 2px solid outline in accent; outline-offset 2px
- Error state: red border and message below; message text meets contrast

Contrast and themes
- Text and borders meet WCAG AA contrast in both light and dark modes
- Focus outline has sufficient contrast on all backgrounds

Responsive behavior
- Layout and spacing are consistent on mobile; no clipped focus outlines
- Error summary remains visible and readable on small screens

Common pitfalls to check
- Duplicate IDs between multiple forms on the page (we use unique IDs like emailInput2)
- Using tooltips for critical validation (avoid; tooltips are supplementary)
- Hidden elements being reported in the summary (we skip display:none)

Implementation notes
- See index.html: sections #formular and #formulare-validate for reference markup
- See assets/css/styleguide.css: Forms section for focus/invalid styles and .tt-error-summary
- See assets/js/styleguide.js: initFormValidation for ARIA handling and error summary

