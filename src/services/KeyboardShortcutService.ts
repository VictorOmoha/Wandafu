import { PlatformService } from './PlatformService';

export interface ShortcutAction {
  id: string;
  description: string;
  defaultShortcut: string;
  category: 'navigation' | 'tabs' | 'ai' | 'media' | 'general';
  handler: () => void;
}

export class KeyboardShortcutService {
  private static instance: KeyboardShortcutService;
  private platformService: PlatformService;
  private shortcuts: Map<string, ShortcutAction> = new Map();
  private keyListeners: Map<string, (event: KeyboardEvent) => void> = new Map();

  private constructor() {
    this.platformService = PlatformService.getInstance();
    this.initializeDefaultShortcuts();
    this.setupGlobalListeners();
  }

  public static getInstance(): KeyboardShortcutService {
    if (!KeyboardShortcutService.instance) {
      KeyboardShortcutService.instance = new KeyboardShortcutService();
    }
    return KeyboardShortcutService.instance;
  }

  private initializeDefaultShortcuts(): void {
    const platformShortcuts = this.platformService.getKeyboardShortcuts();
    const { isMacOS } = this.platformService.getPlatformInfo();

    // Navigation shortcuts
    this.registerShortcut({
      id: 'new-tab',
      description: 'Open new tab',
      defaultShortcut: platformShortcuts.newTab,
      category: 'tabs',
      handler: () => this.handleNewTab()
    });

    this.registerShortcut({
      id: 'close-tab',
      description: 'Close current tab',
      defaultShortcut: platformShortcuts.closeTab,
      category: 'tabs',
      handler: () => this.handleCloseTab()
    });

    this.registerShortcut({
      id: 'reopen-tab',
      description: 'Reopen recently closed tab',
      defaultShortcut: platformShortcuts.reopenTab,
      category: 'tabs',
      handler: () => this.handleReopenTab()
    });

    this.registerShortcut({
      id: 'refresh',
      description: 'Refresh current page',
      defaultShortcut: platformShortcuts.refresh,
      category: 'navigation',
      handler: () => this.handleRefresh()
    });

    // AI shortcuts
    this.registerShortcut({
      id: 'toggle-ai-chat',
      description: 'Toggle AI chat interface',
      defaultShortcut: isMacOS ? 'Cmd+Shift+A' : 'Ctrl+Shift+A',
      category: 'ai',
      handler: () => this.handleToggleAIChat()
    });

    this.registerShortcut({
      id: 'ai-summarize',
      description: 'Summarize current page',
      defaultShortcut: isMacOS ? 'Cmd+Shift+S' : 'Ctrl+Shift+S',
      category: 'ai',
      handler: () => this.handleAISummarize()
    });

    // Media shortcuts
    this.registerShortcut({
      id: 'screenshot',
      description: 'Take screenshot',
      defaultShortcut: isMacOS ? 'Cmd+Shift+3' : 'Ctrl+Shift+S',
      category: 'media',
      handler: () => this.handleScreenshot()
    });

    this.registerShortcut({
      id: 'pop-out-video',
      description: 'Pop out video player',
      defaultShortcut: isMacOS ? 'Cmd+Shift+V' : 'Ctrl+Shift+V',
      category: 'media',
      handler: () => this.handlePopOutVideo()
    });

    // General shortcuts
    this.registerShortcut({
      id: 'toggle-fullscreen',
      description: 'Toggle fullscreen',
      defaultShortcut: platformShortcuts.fullscreen,
      category: 'general',
      handler: () => this.handleToggleFullscreen()
    });

    this.registerShortcut({
      id: 'open-settings',
      description: 'Open settings',
      defaultShortcut: isMacOS ? 'Cmd+,' : 'Ctrl+,',
      category: 'general',
      handler: () => this.handleOpenSettings()
    });
  }

  public registerShortcut(action: ShortcutAction): void {
    this.shortcuts.set(action.id, action);
    this.bindShortcut(action.defaultShortcut, action.handler);
  }

  public unregisterShortcut(id: string): void {
    const action = this.shortcuts.get(id);
    if (action) {
      this.unbindShortcut(action.defaultShortcut);
      this.shortcuts.delete(id);
    }
  }

  public updateShortcut(id: string, newShortcut: string): void {
    const action = this.shortcuts.get(id);
    if (action) {
      this.unbindShortcut(action.defaultShortcut);
      action.defaultShortcut = newShortcut;
      this.bindShortcut(newShortcut, action.handler);
    }
  }

  public getShortcuts(): ShortcutAction[] {
    return Array.from(this.shortcuts.values());
  }

  public getShortcutsByCategory(category: ShortcutAction['category']): ShortcutAction[] {
    return Array.from(this.shortcuts.values()).filter(s => s.category === category);
  }

  private bindShortcut(shortcut: string, handler: () => void): void {
    const listener = (event: KeyboardEvent) => {
      if (this.matchesShortcut(event, shortcut)) {
        event.preventDefault();
        event.stopPropagation();
        handler();
      }
    };

    this.keyListeners.set(shortcut, listener);
    document.addEventListener('keydown', listener);
  }

  private unbindShortcut(shortcut: string): void {
    const listener = this.keyListeners.get(shortcut);
    if (listener) {
      document.removeEventListener('keydown', listener);
      this.keyListeners.delete(shortcut);
    }
  }

  private matchesShortcut(event: KeyboardEvent, shortcut: string): boolean {
    const parts = shortcut.toLowerCase().split('+');
    const key = parts[parts.length - 1];
    const modifiers = parts.slice(0, -1);

    // Check if the key matches
    const eventKey = event.key.toLowerCase();
    if (eventKey !== key && event.code.toLowerCase() !== key) {
      return false;
    }

    // Check modifiers
    const { isMacOS } = this.platformService.getPlatformInfo();
    
    for (const modifier of modifiers) {
      switch (modifier) {
        case 'ctrl':
          if (!event.ctrlKey) return false;
          break;
        case 'cmd':
          if (isMacOS && !event.metaKey) return false;
          if (!isMacOS && !event.ctrlKey) return false;
          break;
        case 'alt':
        case 'option':
          if (!event.altKey) return false;
          break;
        case 'shift':
          if (!event.shiftKey) return false;
          break;
        default:
          return false;
      }
    }

    return true;
  }

  private setupGlobalListeners(): void {
    // Prevent default browser shortcuts that might interfere
    document.addEventListener('keydown', (event) => {
      // Prevent Ctrl+W from closing the browser window
      if ((event.ctrlKey || event.metaKey) && event.key === 'w') {
        // Only prevent if we have tabs to close
        const hasActiveTabs = window.electronAPI?.hasActiveTabs();
        if (hasActiveTabs) {
          event.preventDefault();
        }
      }
    });
  }

  // Shortcut handlers
  private handleNewTab(): void {
    window.electronAPI?.createNewTab();
  }

  private handleCloseTab(): void {
    window.electronAPI?.closeCurrentTab();
  }

  private handleReopenTab(): void {
    window.electronAPI?.reopenLastClosedTab();
  }

  private handleRefresh(): void {
    window.electronAPI?.refreshCurrentTab();
  }

  private handleToggleAIChat(): void {
    window.electronAPI?.toggleAIChat();
  }

  private handleAISummarize(): void {
    window.electronAPI?.summarizeCurrentPage();
  }

  private handleScreenshot(): void {
    window.electronAPI?.takeScreenshot();
  }

  private handlePopOutVideo(): void {
    window.electronAPI?.popOutVideo();
  }

  private handleToggleFullscreen(): void {
    window.electronAPI?.toggleFullscreen();
  }

  private handleOpenSettings(): void {
    window.electronAPI?.openSettings();
  }

  public destroy(): void {
    // Clean up all listeners
    for (const [shortcut] of this.keyListeners) {
      this.unbindShortcut(shortcut);
    }
    this.shortcuts.clear();
  }
}