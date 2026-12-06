'use client'

import React from 'react'
import { ReactLenis } from 'lenis/react'

/**
 * Site-wide smooth scrolling via Lenis. Nested scrollers (code blocks, menus)
 * keep native scrolling; add `data-lenis-prevent` to opt any other element out.
 */
const SmoothScroll = ({ children }: { children: React.ReactNode }) => {
  return (
    <ReactLenis root options={{ anchors: true, allowNestedScroll: true }}>
      {children}
    </ReactLenis>
  )
}

export default SmoothScroll
