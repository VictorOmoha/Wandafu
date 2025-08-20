import { describe, it, expect, beforeEach, jest, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAccessibility, useKeyboardNavigation, useAriaLiveRegion } from '../hooks/useAccessibility';
import { AccessibilityService } from '../services/AccessibilityService';

// Mock the AccessibilityService
vi.mock('../services/AccessibilityService', () => ({
  AccessibilityService: {
    getInstance: vi.fn(() => ({
      registerFocusableElement: vi.fn(),
      unregisterFocusableElement: vi.fn(),
      setRole: vi.fn(),
      setAriaExpanded: vi.fn(),
      setAriaSelected: vi.fn(),
      setAriaDescribedBy: vi.fn(),
      announceToScreenReader: vi.fn()
    }))
  }
}));

describe('useAccessibility', () => {
  let mockAccessibilityService: any;

  beforeEach(() => {
    mockAccessibilityService = AccessibilityService.getInstance();
    vi.clearAllMocks();
  });

  it('should register element on mount', () => {
    const options = {
      id: 'test-element',
      ariaLabel: 'Test Element',
      role: 'button',
      tabIndex: 0
    };

    const { result } = renderHook(() => useAccessibility(options));

    // Simulate ref being set
    act(() => {
      if (result.current.ref.current) {
        result.current.ref.current = document.createElement('div');
      }
    });

    expect(mockAccessibilityService.registerFocusableElement).toHaveBeenCalledWith(
      expect.any(Object),
      {
        id: 'test-element',
        tabIndex: 0,
        ariaLabel: 'Test Element'
      }
    );
    expect(mockAccessibilityService.setRole).toHaveBeenCalledWith(expect.any(Object), 'button');
  });

  it('should unregister element on unmount', () => {
    const options = { id: 'test-element' };
    const { unmount } = renderHook(() => useAccessibility(options));

    unmount();

    expect(mockAccessibilityService.unregisterFocusableElement).toHaveBeenCalledWith('test-element');
  });

  it('should provide announce function', () => {
    const options = { id: 'test-element' };
    const { result } = renderHook(() => useAccessibility(options));

    act(() => {
      result.current.announce('Test message', 'assertive');
    });

    expect(mockAccessibilityService.announceToScreenReader).toHaveBeenCalledWith('Test message', 'assertive');
  });

  it('should provide ARIA state setters', () => {
    const options = { id: 'test-element' };
    const { result } = renderHook(() => useAccessibility(options));

    // Set up a mock element
    const mockElement = document.createElement('div');
    act(() => {
      (result.current.ref as any).current = mockElement;
    });

    act(() => {
      result.current.setAriaExpanded(true);
      result.current.setAriaSelected(false);
      result.current.setAriaDescribedBy('description-id');
    });

    expect(mockAccessibilityService.setAriaExpanded).toHaveBeenCalledWith(mockElement, true);
    expect(mockAccessibilityService.setAriaSelected).toHaveBeenCalledWith(mockElement, false);
    expect(mockAccessibilityService.setAriaDescribedBy).toHaveBeenCalledWith(mockElement, 'description-id');
  });

  it('should handle keyboard events', () => {
    const mockKeyHandler = vi.fn();
    const options = {
      id: 'test-element',
      keyboardHandlers: {
        'Enter': mockKeyHandler
      }
    };

    const { result } = renderHook(() => useAccessibility(options));

    // Set up a mock element
    const mockElement = document.createElement('div');
    act(() => {
      (result.current.ref as any).current = mockElement;
    });

    // Simulate keyboard event
    const enterEvent = new KeyboardEvent('keydown', { key: 'Enter' });
    mockElement.dispatchEvent(enterEvent);

    expect(mockKeyHandler).toHaveBeenCalledWith(enterEvent);
  });

  it('should announce on focus when configured', () => {
    const options = {
      id: 'test-element',
      announceOnFocus: 'Element focused'
    };

    const { result } = renderHook(() => useAccessibility(options));

    // Set up a mock element
    const mockElement = document.createElement('div');
    act(() => {
      (result.current.ref as any).current = mockElement;
    });

    // Simulate focus event
    const focusEvent = new Event('focus');
    mockElement.dispatchEvent(focusEvent);

    expect(mockAccessibilityService.announceToScreenReader).toHaveBeenCalledWith('Element focused');
  });
});

describe('useKeyboardNavigation', () => {
  it('should handle arrow key navigation', () => {
    const items = [
      { id: 'item1', element: document.createElement('div') },
      { id: 'item2', element: document.createElement('div') },
      { id: 'item3', element: document.createElement('div') }
    ];

    const mockOnActivate = vi.fn();
    const { result } = renderHook(() => 
      useKeyboardNavigation(items, { onActivate: mockOnActivate })
    );

    // Mock focus method
    items.forEach(item => {
      item.element!.focus = vi.fn();
    });

    // Test arrow down navigation
    const arrowDownEvent = new KeyboardEvent('keydown', { key: 'ArrowDown' });
    act(() => {
      result.current.handleKeyDown(arrowDownEvent);
    });

    expect(items[1].element!.focus).toHaveBeenCalled();
  });

  it('should handle horizontal navigation', () => {
    const items = [
      { id: 'item1', element: document.createElement('div') },
      { id: 'item2', element: document.createElement('div') }
    ];

    const { result } = renderHook(() => 
      useKeyboardNavigation(items, { orientation: 'horizontal' })
    );

    // Mock focus method
    items.forEach(item => {
      item.element!.focus = vi.fn();
    });

    // Test arrow right navigation
    const arrowRightEvent = new KeyboardEvent('keydown', { key: 'ArrowRight' });
    act(() => {
      result.current.handleKeyDown(arrowRightEvent);
    });

    expect(items[1].element!.focus).toHaveBeenCalled();
  });

  it('should handle activation with Enter key', () => {
    const items = [{ id: 'item1', element: document.createElement('div') }];
    const mockOnActivate = vi.fn();

    const { result } = renderHook(() => 
      useKeyboardNavigation(items, { onActivate: mockOnActivate })
    );

    const enterEvent = new KeyboardEvent('keydown', { key: 'Enter' });
    act(() => {
      result.current.handleKeyDown(enterEvent);
    });

    expect(mockOnActivate).toHaveBeenCalledWith('item1');
  });

  it('should handle wrapping navigation', () => {
    const items = [
      { id: 'item1', element: document.createElement('div') },
      { id: 'item2', element: document.createElement('div') }
    ];

    const { result } = renderHook(() => 
      useKeyboardNavigation(items, { wrap: true })
    );

    // Mock focus method
    items.forEach(item => {
      item.element!.focus = vi.fn();
    });

    // Navigate to last item and then try to go further
    act(() => {
      result.current.focusItem(1); // Focus last item
    });

    const arrowDownEvent = new KeyboardEvent('keydown', { key: 'ArrowDown' });
    act(() => {
      result.current.handleKeyDown(arrowDownEvent);
    });

    // Should wrap to first item
    expect(items[0].element!.focus).toHaveBeenCalled();
  });

  it('should handle Home and End keys', () => {
    const items = [
      { id: 'item1', element: document.createElement('div') },
      { id: 'item2', element: document.createElement('div') },
      { id: 'item3', element: document.createElement('div') }
    ];

    const { result } = renderHook(() => useKeyboardNavigation(items));

    // Mock focus method
    items.forEach(item => {
      item.element!.focus = vi.fn();
    });

    // Test Home key
    const homeEvent = new KeyboardEvent('keydown', { key: 'Home' });
    act(() => {
      result.current.handleKeyDown(homeEvent);
    });
    expect(items[0].element!.focus).toHaveBeenCalled();

    // Test End key
    const endEvent = new KeyboardEvent('keydown', { key: 'End' });
    act(() => {
      result.current.handleKeyDown(endEvent);
    });
    expect(items[2].element!.focus).toHaveBeenCalled();
  });
});

describe('useAriaLiveRegion', () => {
  let mockAccessibilityService: any;

  beforeEach(() => {
    mockAccessibilityService = AccessibilityService.getInstance();
    vi.clearAllMocks();
  });

  it('should provide announce function', () => {
    const { result } = renderHook(() => useAriaLiveRegion());

    act(() => {
      result.current.announce('Test announcement', 'assertive');
    });

    expect(mockAccessibilityService.announceToScreenReader).toHaveBeenCalledWith('Test announcement', 'assertive');
  });

  it('should use polite as default priority', () => {
    const { result } = renderHook(() => useAriaLiveRegion());

    act(() => {
      result.current.announce('Test announcement');
    });

    expect(mockAccessibilityService.announceToScreenReader).toHaveBeenCalledWith('Test announcement', 'polite');
  });
});