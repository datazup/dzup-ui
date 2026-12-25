/**
 * DzButtonGroup — tailwind-variants (tv) style definitions.
 *
 * @module @dzup-ui/core/components/buttons/DzButtonGroup.variants
 */

import type { VariantProps } from 'tailwind-variants'
import { tv } from 'tailwind-variants'

/*
 * Inner borders are dropped with `:where(:not(:first-child))`, not `* + *`. The two match the
 * same children with the same specificity, but a universal sibling rule is tested against the
 * whole page: Chromium restyled every cell of a windowed grid each time a row was inserted.
 */
export const buttonGroupVariants = tv({
  base: 'inline-flex',

  variants: {
    orientation: {
      horizontal: [
        'flex-row',
        '[&>*:not(:first-child):not(:last-child)]:rounded-none',
        '[&>*:first-child]:rounded-e-none',
        '[&>*:last-child]:rounded-s-none',
        '[&>*:where(:not(:first-child))]:border-s-0',
      ].join(' '),
      vertical: [
        'flex-col',
        '[&>*:not(:first-child):not(:last-child)]:rounded-none',
        '[&>*:first-child]:rounded-b-none',
        '[&>*:last-child]:rounded-t-none',
        '[&>*:where(:not(:first-child))]:border-t-0',
      ].join(' '),
    },
  },

  defaultVariants: {
    orientation: 'horizontal',
  },
})

/** Variant prop types extracted from the tv() definition */
export type ButtonGroupVariantProps = VariantProps<typeof buttonGroupVariants>
