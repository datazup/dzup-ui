/**
 * useClipboard — Unit tests.
 */
import type { UseClipboardReturn } from './useClipboard.ts'

import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { defineComponent } from 'vue'
import { useClipboard } from './useClipboard.ts'

/** Helper component that mounts the composable in a real lifecycle */
function createWrapper(options?: { resetDelay?: number }) {
  let composable!: UseClipboardReturn

  const wrapper = mount(
    defineComponent({
      setup() {
        composable = useClipboard(options)
        return {}
      },
      template: '<div />',
    }),
    { attachTo: document.body },
  )

  return { wrapper, composable }
}

describe('useClipboard', () => {
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  const execCommand = Object.getOwnPropertyDescriptor(document, 'execCommand')

  afterEach(() => {
    if (clipboard)
      Object.defineProperty(navigator, 'clipboard', clipboard)
    else
      Reflect.deleteProperty(navigator, 'clipboard')
    if (execCommand)
      Object.defineProperty(document, 'execCommand', execCommand)
    else
      Reflect.deleteProperty(document, 'execCommand')
    vi.useRealTimers()
  })

  it('copies text using navigator.clipboard.writeText', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    document.execCommand = vi.fn()

    const { wrapper, composable } = createWrapper()

    await composable.copy('hello')
    expect(writeText).toHaveBeenCalledWith('hello')
    expect(document.execCommand).not.toHaveBeenCalled()
    expect(composable.copied.value).toBe(true)

    wrapper.unmount()
  })

  it('auto-resets copied state after resetDelay', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })

    const { wrapper, composable } = createWrapper({ resetDelay: 500 })

    await composable.copy('test')
    expect(composable.copied.value).toBe(true)

    vi.advanceTimersByTime(499)
    expect(composable.copied.value).toBe(true)

    vi.advanceTimersByTime(1)
    expect(composable.copied.value).toBe(false)

    wrapper.unmount()
  })

  it('uses default resetDelay of 2000ms', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })

    const { wrapper, composable } = createWrapper()

    await composable.copy('test')
    expect(composable.copied.value).toBe(true)

    vi.advanceTimersByTime(1999)
    expect(composable.copied.value).toBe(true)

    vi.advanceTimersByTime(1)
    expect(composable.copied.value).toBe(false)

    wrapper.unmount()
  })

  it('reports isSupported as true when clipboard API exists', () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn() } })

    const { wrapper, composable } = createWrapper()
    expect(composable.isSupported.value).toBe(true)

    wrapper.unmount()
  })

  it('falls back to execCommand when clipboard API is unavailable', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { /* no writeText */ },
      writable: true,
      configurable: true,
    })

    document.execCommand = vi.fn().mockReturnValue(true)

    const { wrapper, composable } = createWrapper()

    expect(composable.isSupported.value).toBe(false)
    await composable.copy('fallback text')

    expect(document.execCommand).toHaveBeenCalledWith('copy')
    expect(composable.copied.value).toBe(true)

    wrapper.unmount()
  })

  it('falls back to execCommand when writeText rejects', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'))
    Object.assign(navigator, { clipboard: { writeText } })
    document.execCommand = vi.fn().mockReturnValue(true)

    const { wrapper, composable } = createWrapper()

    await composable.copy('fallback text')
    expect(writeText).toHaveBeenCalledWith('fallback text')
    expect(document.execCommand).toHaveBeenCalledExactlyOnceWith('copy')
    expect(composable.copied.value).toBe(true)
    expect(document.querySelector('textarea')).toBeNull()

    wrapper.unmount()
  })

  it('sets copied to false when copy fails', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'))
    Object.assign(navigator, { clipboard: { writeText } })
    document.execCommand = vi.fn().mockReturnValue(false)

    const { wrapper, composable } = createWrapper()

    await expect(composable.copy('fail')).resolves.toBeUndefined()
    expect(writeText).toHaveBeenCalledWith('fail')
    expect(document.execCommand).toHaveBeenCalledExactlyOnceWith('copy')
    expect(composable.copied.value).toBe(false)
    expect(document.querySelector('textarea')).toBeNull()

    wrapper.unmount()
  })

  it.each([true, false])('restores button focus when execCommand returns %s', async (result) => {
    Object.assign(navigator, { clipboard: {} })
    document.execCommand = vi.fn().mockReturnValue(result)
    const { wrapper, composable } = createWrapper()
    const button = document.createElement('button')
    wrapper.element.appendChild(button)
    button.focus()

    try {
      await composable.copy('fallback text')
      expect(document.execCommand).toHaveBeenCalledExactlyOnceWith('copy')
      expect(composable.copied.value).toBe(result)
      expect(document.activeElement).toBe(button)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('copies inside the focused button’s dialog and removes the textarea', async () => {
    Object.assign(navigator, { clipboard: {} })
    const { wrapper, composable } = createWrapper()
    const dialog = wrapper.element
    dialog.setAttribute('role', 'dialog')
    const button = document.createElement('button')
    dialog.appendChild(button)
    button.focus()
    document.execCommand = vi.fn(() => dialog.querySelector('textarea') !== null)

    try {
      await composable.copy('fallback text')
      expect(document.execCommand).toHaveBeenCalledExactlyOnceWith('copy')
      expect(composable.copied.value).toBe(true)
      expect(document.querySelector('textarea')).toBeNull()
    }
    finally {
      wrapper.unmount()
    }
  })

  it('skips execCommand when a focus trap takes focus from the textarea', async () => {
    Object.assign(navigator, { clipboard: {} })
    document.execCommand = vi.fn().mockReturnValue(true)
    const { wrapper, composable } = createWrapper()
    const button = document.createElement('button')
    wrapper.element.appendChild(button)
    button.focus()
    function trapFocus(event: FocusEvent) {
      if (event.target instanceof HTMLTextAreaElement)
        button.focus()
    }
    document.addEventListener('focusin', trapFocus)

    try {
      await expect(composable.copy('fallback text')).resolves.toBeUndefined()
      expect(composable.copied.value).toBe(false)
      expect(document.execCommand).not.toHaveBeenCalled()
      expect(document.querySelector('textarea')).toBeNull()
    }
    finally {
      document.removeEventListener('focusin', trapFocus)
      wrapper.unmount()
    }
  })

  it('clears timeout on unmount to avoid leaks', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })

    const { wrapper, composable } = createWrapper({ resetDelay: 5000 })

    await composable.copy('hello')
    expect(composable.copied.value).toBe(true)

    // Unmount before the reset fires
    wrapper.unmount()

    // Advance past the delay — copied should remain true (no reset ran)
    vi.advanceTimersByTime(6000)
    expect(composable.copied.value).toBe(true)
  })

  it('resets previous timeout when copy is called again', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })

    const { wrapper, composable } = createWrapper({ resetDelay: 1000 })

    await composable.copy('first')
    vi.advanceTimersByTime(800)
    expect(composable.copied.value).toBe(true)

    // Copy again — this should reset the timer
    await composable.copy('second')
    vi.advanceTimersByTime(800)
    expect(composable.copied.value).toBe(true)

    vi.advanceTimersByTime(200)
    expect(composable.copied.value).toBe(false)

    wrapper.unmount()
  })
})
