/**
 * Mock Electron APIs for browser compatibility
 * These will be replaced by actual Electron APIs when running in Electron
 */

export const BrowserWindow = class MockBrowserWindow {
  webContents: any
  
  constructor(options?: any) {
    this.webContents = {
      loadURL: (url: string) => Promise.resolve(),
      executeJavaScript: (code: string) => Promise.resolve(),
      isDestroyed: () => false,
      on: (event: string, callback: Function) => {},
      once: (event: string, callback: Function) => {},
      removeAllListeners: () => {},
      getURL: () => 'about:blank',
      getTitle: () => 'Mock Tab',
      canGoBack: () => false,
      canGoForward: () => false,
      goBack: () => {},
      goForward: () => {},
      reload: () => {},
      stop: () => {}
    }
  }
  
  close() {}
  isDestroyed() { return false }
  show() {}
  hide() {}
  focus() {}
  blur() {}
  on(event: string, callback: Function) {}
  once(event: string, callback: Function) {}
  removeAllListeners() {}
}

export const webContents = {
  getAllWebContents: () => [],
  fromId: (id: number) => null
}

export const nativeImage = {
  createFromBuffer: (buffer: Buffer) => ({ toPNG: () => buffer }),
  createFromPath: (path: string) => ({ toPNG: () => Buffer.alloc(0) })
}

export const dialog = {
  showSaveDialog: () => Promise.resolve({ canceled: false, filePath: 'mock-path' }),
  showOpenDialog: () => Promise.resolve({ canceled: false, filePaths: ['mock-path'] })
}

export const app = {
  getPath: (name: string) => `/mock-path/${name}`,
  getName: () => 'AI Browser',
  getVersion: () => '1.0.0'
}

export const ipcRenderer = {
  invoke: (channel: string, ...args: any[]) => Promise.resolve(null),
  on: (channel: string, callback: Function) => {},
  once: (channel: string, callback: Function) => {},
  removeAllListeners: (channel?: string) => {}
}

export const contextBridge = {
  exposeInMainWorld: (apiKey: string, api: any) => {
    (window as any)[apiKey] = api
  }
}