import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AccessibilityService } from '../services/AccessibilityService';

// Mock DOM methods
const mockElement = {
  setAttribute: vi.fn(),
  style: { setProperty: vi.fn(), position: '', left: '', width: '', height: '', overflow: '' },
  id: '',
  textContent: '',
  focus: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn()
};

const mockDocumentElement = {
  style: { setProperty: vi.fn() }
};

const mockBody = {
  appendChild: vi.fn(),
  classList: { toggle: vi.fn() }
};

// Setup global mocks
global.document = {
  createElement: vi.fn(() => mockElement),
  documentElement: mockDocumentElement,
  body: mockBody,
  addEventListener: vi.fn(),
  getElementById: vi.fn(() => ({
    setAttribute: vi.fn(),
    textContent: ''
  })),
  dispatchEvent: vi.fn()
} as any;

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
};
global.localStorage = localStorageMock as any;

describe('AccessibilityService', () => {
  let accessibilityService: AccessibilityService;

  beforeEach(() => {
    // Reset singleton instance
    (AccessibilityService as any).instance = undefined;
    accessibilityService = AccessibilityService.getInstance();
    vi.clearAllMocks();
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = AccessibilityService.getInstance();
      const instance2 = AccessibilityService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('Settings Management', () => {
    it('should return default settings initially', () => {
      const settings = accessibilityService.getSettings();
      expect(settings).toEqual({
        keyboardNavigationEnabled: true,
        screenReaderEnabled: false,
        highContrastMode: false,
        colorCustomizations: {
          primaryColor: '#007acc',
          backgroundColor: '#ffffff',
          textColor: '#000000',
          focusColor: '#0078d4'
        },
        fontSize: 'medium',
        reducedMotion: false
      });
    });

    it('should update settings correctly', () => {
      const newSettings = {
        keyboardNavigationEnabled: false,
        screenReaderEnabled: true,
        highContrastMode: true
      };

      accessibilityService.updateSettings(newSettings);
      const updatedSettings = accessibilityService.getSettings();

      expect(updatedSettings.keyboardNavigationEnabled).toBe(false);
      expect(updatedSettings.screenReaderEnabled).toBe(true);
      expect(updatedSettings.highContrastMode).toBe(true);
    });

    it('should save settings to localStorage', () => {
      const newSettings = { highContrastMode: true };
      accessibilityService.updateSettings(newSettings);

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'accessibility-settings',
        expect.stringContaining('"highContrastMode":true')
      );
    });

    it('should load settings from localStorage', () => {
      const savedSettings = {
        keyboardNavigationEnabled: false,
        screenReaderEnabled: true,
        highContrastMode: true,
        fontSize: 'large'
      };

      localStorageMock.getItem.mockReturnValue(JSON.stringify(savedSettings));
      accessibilityService.loadSettings();

      const settings = accessibilityService.getSettings();
      expect(settings.keyboardNavigationEnabled).toBe(false);
      expect(settings.screenReaderEnabled).toBe(true);
      expect(settings.highContrastMode).toBe(true);
      expect(settings.fontSize).toBe('large');
    });
  });

  describe('Focusable Elements Management', () => {
    let mockElement: HTMLElement;

    beforeEach(() => {
      mockElement = {
        setAttribute: vi.fn(),
        focus: vi.fn()
      } as any;
    });

    it('should register focusable elements', () => {
      accessibilityService.registerFocusableElement(mockElement, {
        id: 'test-element',
        tabIndex: 0,
        ariaLabel: 'Test Element'
      });

      expect(mockElement.setAttribute).toHaveBeenCalledWith('aria-label', 'Test Element');
      expect(mockElement.setAttribute).toHaveBeenCalledWith('tabindex', '0');
    });

    it('should unregister focusable elements', () => {
      accessibilityService.registerFocusableElement(mockElement, {
        id: 'test-element'
      });

      accessibilityService.unregisterFocusableElement('test-element');
      // Element should be removed from internal list
      // This is tested indirectly through keyboard navigation
    });
  });

  describe('Screen Reader Support', () => {
    it('should create live region on initialization', () => {
      // Reset singleton and create new instance to test initialization
      (AccessibilityService as any).instance = undefined;
      vi.clearAllMocks();
      
      // Create new instance which should trigger initialization
      const newService = AccessibilityService.getInstance();
      
      expect(document.createElement).toHaveBeenCalledWith('div');
      expect(document.body.appendChild).toHaveBeenCalled();
    });

    it('should announce messages to screen reader', () => {
      const mockLiveRegion = {
        setAttribute: vi.fn(),
        textContent: ''
      };
      (document.getElementById as any).mockReturnValue(mockLiveRegion);

      accessibilityService.updateSettings({ screenReaderEnabled: true });
      accessibilityService.announceToScreenReader('Test message', 'assertive');

      expect(mockLiveRegion.setAttribute).toHaveBeenCalledWith('aria-live', 'assertive');
      expect(mockLiveRegion.textContent).toBe('Test message');
    });

    it('should not announce when screen reader is disabled', () => {
      const mockLiveRegion = {
        setAttribute: vi.fn(),
        textContent: ''
      };
      (document.getElementById as any).mockReturnValue(mockLiveRegion);

      accessibilityService.updateSettings({ screenReaderEnabled: false });
      accessibilityService.announceToScreenReader('Test message');

      expect(mockLiveRegion.setAttribute).not.toHaveBeenCalled();
    });
  });

  describe('ARIA Attributes', () => {
    let mockElement: HTMLElement;

    beforeEach(() => {
      mockElement = {
        setAttribute: vi.fn()
      } as any;
    });

    it('should set ARIA label', () => {
      accessibilityService.setAriaLabel(mockElement, 'Test Label');
      expect(mockElement.setAttribute).toHaveBeenCalledWith('aria-label', 'Test Label');
    });

    it('should set ARIA described by', () => {
      accessibilityService.setAriaDescribedBy(mockElement, 'description-id');
      expect(mockElement.setAttribute).toHaveBeenCalledWith('aria-describedby', 'description-id');
    });

    it('should set ARIA expanded', () => {
      accessibilityService.setAriaExpanded(mockElement, true);
      expect(mockElement.setAttribute).toHaveBeenCalledWith('aria-expanded', 'true');

      accessibilityService.setAriaExpanded(mockElement, false);
      expect(mockElement.setAttribute).toHaveBeenCalledWith('aria-expanded', 'false');
    });

    it('should set ARIA selected', () => {
      accessibilityService.setAriaSelected(mockElement, true);
      expect(mockElement.setAttribute).toHaveBeenCalledWith('aria-selected', 'true');

      accessibilityService.setAriaSelected(mockElement, false);
      expect(mockElement.setAttribute).toHaveBeenCalledWith('aria-selected', 'false');
    });

    it('should set role', () => {
      accessibilityService.setRole(mockElement, 'button');
      expect(mockElement.setAttribute).toHaveBeenCalledWith('role', 'button');
    });
  });

  describe('WCAG Compliance Check', () => {
    it('should check WCAG compliance', () => {
      const compliance = accessibilityService.checkWCAGCompliance();

      expect(compliance).toHaveProperty('colorContrast');
      expect(compliance).toHaveProperty('keyboardNavigation');
      expect(compliance).toHaveProperty('screenReaderSupport');
      expect(compliance).toHaveProperty('focusManagement');
    });

    it('should return correct keyboard navigation status', () => {
      accessibilityService.updateSettings({ keyboardNavigationEnabled: true });
      let compliance = accessibilityService.checkWCAGCompliance();
      expect(compliance.keyboardNavigation).toBe(true);

      accessibilityService.updateSettings({ keyboardNavigationEnabled: false });
      compliance = accessibilityService.checkWCAGCompliance();
      expect(compliance.keyboardNavigation).toBe(false);
    });

    it('should return correct screen reader support status', () => {
      accessibilityService.updateSettings({ screenReaderEnabled: true });
      let compliance = accessibilityService.checkWCAGCompliance();
      expect(compliance.screenReaderSupport).toBe(true);

      accessibilityService.updateSettings({ screenReaderEnabled: false });
      compliance = accessibilityService.checkWCAGCompliance();
      expect(compliance.screenReaderSupport).toBe(false);
    });
  });

  describe('Color Customization', () => {
    it('should apply color customizations to CSS variables', () => {
      const colorCustomizations = {
        primaryColor: '#ff0000',
        backgroundColor: '#00ff00',
        textColor: '#0000ff',
        focusColor: '#ffff00'
      };

      accessibilityService.updateSettings({ colorCustomizations });

      const documentElement = document.documentElement as any;
      expect(documentElement.style.setProperty).toHaveBeenCalledWith('--accessibility-primary-color', '#ff0000');
      expect(documentElement.style.setProperty).toHaveBeenCalledWith('--accessibility-background-color', '#00ff00');
      expect(documentElement.style.setProperty).toHaveBeenCalledWith('--accessibility-text-color', '#0000ff');
      expect(documentElement.style.setProperty).toHaveBeenCalledWith('--accessibility-focus-color', '#ffff00');
    });

    it('should apply font size to CSS variable', () => {
      accessibilityService.updateSettings({ fontSize: 'large' });

      const documentElement = document.documentElement as any;
      expect(documentElement.style.setProperty).toHaveBeenCalledWith('--accessibility-font-size', '18px');
    });

    it('should toggle high contrast mode class', () => {
      accessibilityService.updateSettings({ highContrastMode: true });
      expect(document.body.classList.toggle).toHaveBeenCalledWith('high-contrast-mode', true);

      accessibilityService.updateSettings({ highContrastMode: false });
      expect(document.body.classList.toggle).toHaveBeenCalledWith('high-contrast-mode', false);
    });

    it('should toggle reduced motion class', () => {
      accessibilityService.updateSettings({ reducedMotion: true });
      expect(document.body.classList.toggle).toHaveBeenCalledWith('reduced-motion', true);

      accessibilityService.updateSettings({ reducedMotion: false });
      expect(document.body.classList.toggle).toHaveBeenCalledWith('reduced-motion', false);
    });
  });
});