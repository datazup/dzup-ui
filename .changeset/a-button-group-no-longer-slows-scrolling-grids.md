---
"@dzup-ui/core": patch
---

**`DzButtonGroup` no longer slows down scrolling elsewhere on the page.**

It dropped its inner borders with a `> * + *` rule. A universal sibling rule is tested against every
element, not only button groups, and in Chromium a windowed grid with `aria-activedescendant` had all its
cells restyled each time a row was inserted. Measured on Pro's `DzSpreadsheet`: about 8 ms of style work a
frame while scrolling, 0.75 ms with the new selector. The group looks the same, and the new rule has the
same specificity.
