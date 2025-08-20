import { useRef, useEffect, useCallback } from 'react'
import { AccessibilityService } from '../services/AccessibilityService'

export interface UseAccessibilityOptions {
  id: string
  role?: string
  ariaLabel?: string
  keyboardHandlers?: Record<string, (event: KeyboardEvent) => void>
}

export const useAccessibility = (options: UseAccessibilityOptions) => {
  const elementRef = useRef<HTMLElement>(null)
  const accessibilityService = AccessibilityService.getInstance()

  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    accessibilityService.announce(message, priority)
  }, [accessibilityService])

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    // Set accessibility attributes
    element.id = options.id
    if (options.role) element.setAttribute('role', options.role)
    if (options.ariaLabel) element.setAttribute('aria-label', options.ariaLabel)

    // Register keyboard handlers
    const handleKeyDown = (event: KeyboardEvent) => {
      const handler = options.keyboardHandlers?.[event.key]
      if (handler) {
        handler(event)
      }
    }

    if (options.keyboardHandlers) {
      element.addEventListener('keydown', handleKeyDown)
    }

    return () => {
      if (options.keyboardHandlers) {
        element.removeEventListener('keydown', handleKeyDown)
      }
    }
  }, [options])

  return {
    ref: elementRef,
    announce
  }
}

export const useKeyboardNavigation = () => {
  // Simplified keyboard navigation hook
  return {
    handleKeyDown: (event: KeyboardEvent) => {
      // Basic keyboard navigation logic
      console.log('Key pressed:', event.key)
    }
  }
}

export const useAriaLiveRegion = () => {
  // Simplified ARIA live region hook
  return {
    announce: (message: string) => {
      console.log('Announcing:', message)
    }
  }
}