import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { KeyboardShortcutService } from '../services/KeyboardShortcutService';
import { PlatformService } from '../services/PlatformService';

// Mock PlatformService
vi.mock('../services/PlatformService', () => ({
  PlatformService: {
    getInstance: vi.fn(() => ({
      getPlatformInfo: vi.fn(() => ({
        type: 'windows',
        isWindows: true,
        isMacOS: false,
        isLinux: false
      })),
      getKeyboardShortcuts: vi.fn(() => ({
        newTab: 'Ctrl+T',
        closeTab: 'Ctrl+W',
        reopenTab: 'Ctrl+Shift+T',
        refresh: 'Ctrl+R',
        devTools: 'Ctrl+Shift+I',
        fullscreen: 'F11',
        quit: 'Ctrl+Q'
      }))
    }))
  }
}));

// Mock window.electronAPI
Object.defineProperty(window, 'electronAPI', {
  value: {
    createNewTab: vi.fn(),
    closeCurrentTab: vi.fn(),
    reopenLastClosedTab: vi.fn(),
    refreshCurrentTab: vi.fn(),
    toggleAIChat: vi.fn(),
    summarizeCurrentPage: vi.fn(),
    takeScreenshot: vi.fn(),
    popOutVideo: vi.fn(),
    toggleFullscreen: vi.fn(),
    openSettings: vi.fn(),
    hasActiveTabs: vi.fn(() => true)
  },
  writable: true
});

describe('KeyboardShortcutService', () => {
  let keyboardShortcutService: KeyboardShortcutService;
  let mockElectronAPI: any;

  beforeEach(() => {
    // Reset singleton instance
    (KeyboardShortcutService as any).instance = undefined;
    keyboardShortcutService = KeyboardShortcutService.getInstance();
    mockElectronAPI = window.electronAPI;
    
    // Clear all event listeners
    document.removeEventListener = vi.fn();
    document.addEventListener = vi.fn();
  });

  afterEach(() => {
    vi.clearAllMocks();
    keyboardShortcutService.destroy();
  });

  describe('getInstance', () => {
    it('should return singleton instance', () => {
      const instance1 = KeyboardShortcutService.getInstance();
      const instance2 = KeyboardShortcutService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('registerShortcut', () => {
    it('should register a new shortcut', () => {
      const mockHandler = vi.fn();
      const shortcut = {
        id: 'test-shortcut',
        description: 'Test shortcut',
        defaultShortcut: 'Ctrl+X',
        category: 'general' as const,
        handler: mockHandler
      };

      keyboardShortcutService.registerShortcut(shortcut);
      const shortcuts = keyboardShortcutService.getShortcuts();
      
      expect(shortcuts).toContainEqual(shortcut);
      expect(document.addEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
    });
  });

  describe('unregisterShortcut', () => {
    it('should unregister an existing shortcut', () => {
      const mockHandler = vi.fn();
      const shortcut = {
        id: 'test-shortcut',
        description: 'Test shortcut',
        defaultShortcut: 'Ctrl+X',
        category: 'general' as const,
        handler: mockHandler
      };

      keyboardShortcutService.registerShortcut(shortcut);
      keyboardShortcutService.unregisterShortcut('test-shortcut');
      
      const shortcuts = keyboardShortcutService.getShortcuts();
      expect(shortcuts).not.toContainEqual(shortcut);
      expect(document.removeEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
    });
  });

  describe('updateShortcut', () => {
    it('should update an existing shortcut', () => {
      const mockHandler = vi.fn();
      const shortcut = {
        id: 'test-shortcut',
        description: 'Test shortcut',
        defaultShortcut: 'Ctrl+X',
        category: 'general' as const,
        handler: mockHandler
      };

      keyboardShortcutService.registerShortcut(shortcut);
      keyboardShortcutService.updateShortcut('test-shortcut', 'Ctrl+Y');
      
      const shortcuts = keyboardShortcutService.getShortcuts();
      const updatedShortcut = shortcuts.find(s => s.id === 'test-shortcut');
      
      expect(updatedShortcut?.defaultShortcut).toBe('Ctrl+Y');
    });
  });

  describe('getShortcuts', () => {
    it('should return all registered shortcuts', () => {
      const shortcuts = keyboardShortcutService.getShortcuts();
      
      expect(shortcuts.length).toBeGreaterThan(0);
      expect(shortcuts.some(s => s.id === 'new-tab')).toBe(true);
      expect(shortcuts.some(s => s.id === 'close-tab')).toBe(true);
    });
  });

  describe('getShortcutsByCategory', () => {
    it('should return shortcuts filtered by category', () => {
      const tabShortcuts = keyboardShortcutService.getShortcutsByCategory('tabs');
      const aiShortcuts = keyboardShortcutService.getShortcutsByCategory('ai');
      
      expect(tabShortcuts.every(s => s.category === 'tabs')).toBe(true);
      expect(aiShortcuts.every(s => s.category === 'ai')).toBe(true);
      expect(tabShortcuts.some(s => s.id === 'new-tab')).toBe(true);
      expect(aiShortcuts.some(s => s.id === 'toggle-ai-chat')).toBe(true);
    });
  });

  describe('shortcut handlers', () => {
    it('should call electronAPI for new tab', () => {
      const shortcuts = keyboardShortcutService.getShortcuts();
      const newTabShortcut = shortcuts.find(s => s.id === 'new-tab');
      
      newTabShortcut?.handler();
      expect(mockElectronAPI.createNewTab).toHaveBeenCalled();
    });

    it('should call electronAPI for close tab', () => {
      const shortcuts = keyboardShortcutService.getShortcuts();
      const closeTabShortcut = shortcuts.find(s => s.id === 'close-tab');
      
      closeTabShortcut?.handler();
      expect(mockElectronAPI.closeCurrentTab).toHaveBeenCalled();
    });

    it('should call electronAPI for reopen tab', () => {
      const shortcuts = keyboardShortcutService.getShortcuts();
      const reopenTabShortcut = shortcuts.find(s => s.id === 'reopen-tab');
      
      reopenTabShortcut?.handler();
      expect(mockElectronAPI.reopenLastClosedTab).toHaveBeenCalled();
    });

    it('should call electronAPI for refresh', () => {
      const shortcuts = keyboardShortcutService.getShortcuts();
      const refreshShortcut = shortcuts.find(s => s.id === 'refresh');
      
      refreshShortcut?.handler();
      expect(mockElectronAPI.refreshCurrentTab).toHaveBeenCalled();
    });

    it('should call electronAPI for AI chat toggle', () => {
      const shortcuts = keyboardShortcutService.getShortcuts();
      const aiChatShortcut = shortcuts.find(s => s.id === 'toggle-ai-chat');
      
      aiChatShortcut?.handler();
      expect(mockElectronAPI.toggleAIChat).toHaveBeenCalled();
    });

    it('should call electronAPI for AI summarize', () => {
      const shortcuts = keyboardShortcutService.getShortcuts();
      const aiSummarizeShortcut = shortcuts.find(s => s.id === 'ai-summarize');
      
      aiSummarizeShortcut?.handler();
      expect(mockElectronAPI.summarizeCurrentPage).toHaveBeenCalled();
    });

    it('should call electronAPI for screenshot', () => {
      const shortcuts = keyboardShortcutService.getShortcuts();
      const screenshotShortcut = shortcuts.find(s => s.id === 'screenshot');
      
      screenshotShortcut?.handler();
      expect(mockElectronAPI.takeScreenshot).toHaveBeenCalled();
    });

    it('should call electronAPI for pop out video', () => {
      const shortcuts = keyboardShortcutService.getShortcuts();
      const popOutVideoShortcut = shortcuts.find(s => s.id === 'pop-out-video');
      
      popOutVideoShortcut?.handler();
      expect(mockElectronAPI.popOutVideo).toHaveBeenCalled();
    });

    it('should call electronAPI for toggle fullscreen', () => {
      const shortcuts = keyboardShortcutService.getShortcuts();
      const fullscreenShortcut = shortcuts.find(s => s.id === 'toggle-fullscreen');
      
      fullscreenShortcut?.handler();
      expect(mockElectronAPI.toggleFullscreen).toHaveBeenCalled();
    });

    it('should call electronAPI for open settings', () => {
      const shortcuts = keyboardShortcutService.getShortcuts();
      const settingsShortcut = shortcuts.find(s => s.id === 'open-settings');
      
      settingsShortcut?.handler();
      expect(mockElectronAPI.openSettings).toHaveBeenCalled();
    });
  });

  describe('macOS shortcuts', () => {
    beforeEach(() => {
      const mockPlatformService = vi.mocked(PlatformService.getInstance());
      mockPlatformService.getPlatformInfo.mockReturnValue({
        type: 'macos',
        version: '12.0',
        arch: 'x64',
        isWindows: false,
        isMacOS: true,
        isLinux: false
      });
      mockPlatformService.getKeyboardShortcuts.mockReturnValue({
        newTab: 'Cmd+T',
        closeTab: 'Cmd+W',
        reopenTab: 'Cmd+Shift+T',
        refresh: 'Cmd+R',
        devTools: 'Cmd+Option+I',
        fullscreen: 'Ctrl+Cmd+F',
        quit: 'Cmd+Q'
      });

      (KeyboardShortcutService as any).instance = undefined;
      keyboardShortcutService = KeyboardShortcutService.getInstance();
    });

    it('should use Cmd shortcuts for macOS', () => {
      const shortcuts = keyboardShortcutService.getShortcuts();
      const newTabShortcut = shortcuts.find(s => s.id === 'new-tab');
      const aiChatShortcut = shortcuts.find(s => s.id === 'toggle-ai-chat');
      
      expect(newTabShortcut?.defaultShortcut).toBe('Cmd+T');
      expect(aiChatShortcut?.defaultShortcut).toBe('Cmd+Shift+A');
    });
  });

  describe('destroy', () => {
    it('should clean up all listeners and shortcuts', () => {
      keyboardShortcutService.destroy();
      
      const shortcuts = keyboardShortcutService.getShortcuts();
      expect(shortcuts).toHaveLength(0);
    });
  });
});