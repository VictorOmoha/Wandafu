import '@testing-library/jest-dom'
import { vi } from 'vitest'

// Mock Electron API for testing
Object.defineProperty(window, 'electronAPI', {
  value: {
    createTab: vi.fn(),
    closeTab: vi.fn(),
    navigateTab: vi.fn(),
    chatWithAI: vi.fn(),
    automateTask: vi.fn(),
    generateContent: vi.fn(),
    captureScreenshot: vi.fn(),
    popOutVideo: vi.fn(),
    getUserPreferences: vi.fn(),
    saveUserPreferences: vi.fn(),
  },
  writable: true,
})

// Mock DOM methods for testing
Object.defineProperty(Element.prototype, 'scrollIntoView', {
  value: vi.fn(),
  writable: true,
})

// Mock framer-motion for testing
vi.mock('framer-motion', () => ({
  motion: {
    div: 'div',
    button: 'button',
    span: 'span',
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
}))

// Mock styled-components for testing
vi.mock('styled-components', () => {
  const React = require('react')
  
  const createStyledComponent = (tag: string) => {
    return React.forwardRef((props: any, ref: any) => {
      const { children, ...otherProps } = props;
      return React.createElement(tag, { ...otherProps, ref }, children);
    });
  };
  
  const mockStyled = new Proxy(createStyledComponent, {
    get: (target, prop) => {
      if (typeof prop === 'string') {
        return () => createStyledComponent(prop);
      }
      return target;
    },
    apply: (target, thisArg, args) => {
      return () => createStyledComponent(args[0]);
    }
  });
  
  return {
    default: mockStyled,
    css: () => '',
    keyframes: () => '',
    ThemeProvider: ({ children }: { children: React.ReactNode }) => children,
  };
})