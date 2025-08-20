// Electron main process entry point
import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { join } from 'path'
import { browserEngine } from './services/BrowserEngine'
import { videoDetectionService } from './services/VideoDetectionService'
import { videoPopOutManager } from './services/VideoPopOutManager'
import { screenshotService } from './services/ScreenshotService'
import { PlatformService } from './services/PlatformService'
import { FileSystemService } from './services/FileSystemService'

const isDev = process.env.NODE_ENV === 'development'

function createWindow(): void {
  const platformService = PlatformService.getInstance()
  const platformInfo = platformService.getPlatformInfo()
  const uiConfig = platformService.getUIConfig()

  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    titleBarStyle: uiConfig.nativeMenuBar ? 'default' : 'hidden',
    titleBarOverlay: !uiConfig.nativeMenuBar ? {
      color: '#2f3241',
      symbolColor: '#74b1be',
      height: uiConfig.titleBarHeight
    } : undefined,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webviewTag: true,
      webSecurity: false, // Allow loading external content
      preload: join(__dirname, 'preload.js')
    }
  })

  // Platform-specific window setup
  if (platformInfo.isMacOS && uiConfig.nativeMenuBar) {
    // macOS with native menu bar
    mainWindow.setMenuBarVisibility(true)
  } else {
    // Custom title bar for Windows/Linux or macOS without native menu
    mainWindow.setMenuBarVisibility(false)
  }

  if (isDev) {
    mainWindow.loadURL('http://localhost:3002')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../dist-react/index.html'))
  }

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
  })
}

// Set up IPC handlers for browser engine operations
function setupIpcHandlers(): void {
  // Tab management
  ipcMain.handle('create-tab', async (event, url: string) => {
    try {
      return await browserEngine.createTab(url)
    } catch (error) {
      console.error('Failed to create tab:', error)
      throw error
    }
  })

  ipcMain.handle('close-tab', async (event, tabId: string) => {
    try {
      await browserEngine.closeTab(tabId)
    } catch (error) {
      console.error('Failed to close tab:', error)
      throw error
    }
  })

  ipcMain.handle('navigate-tab', async (event, tabId: string, url: string) => {
    try {
      await browserEngine.navigateTab(tabId, url)
    } catch (error) {
      console.error('Failed to navigate tab:', error)
      throw error
    }
  })

  ipcMain.handle('get-tab', async (event, tabId: string) => {
    return browserEngine.getTab(tabId)
  })

  ipcMain.handle('get-all-tabs', async () => {
    return browserEngine.getAllTabs()
  })

  ipcMain.handle('update-tab-usage', async (event, tabId: string) => {
    browserEngine.updateTabUsage(tabId)
  })

  ipcMain.handle('set-active-tab', async (event, tabId: string) => {
    browserEngine.setActiveTab(tabId)
  })

  // AI operations
  ipcMain.handle('chat-ai', async (event, message: string, context: any) => {
    try {
      // Simple AI chat implementation
      const responses = [
        "I can help you browse the web more efficiently. What would you like to know about this page?",
        "This page appears to contain information about " + (context?.title || "various topics") + ". Would you like me to summarize it?",
        "I can help you navigate, search, or analyze web content. What specific task would you like assistance with?",
        "Based on the current page, I can help you find related information or perform actions. What would you like to do?",
        "I'm here to assist with your browsing experience. Feel free to ask me about the content on this page or request help with navigation."
      ]
      
      const randomResponse = responses[Math.floor(Math.random() * responses.length)]
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      return {
        response: randomResponse,
        context: context,
        timestamp: new Date().toISOString()
      }
    } catch (error) {
      console.error('Chat AI error:', error)
      return {
        response: "I'm sorry, I encountered an error processing your request. Please try again.",
        error: true
      }
    }
  })

  ipcMain.handle('automate-task', async (event, task: string) => {
    try {
      // Simple automation implementation
      console.log('Automating task:', task)
      
      // Simulate task processing
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      const automationResults = {
        'navigate to google': {
          success: true,
          message: 'Navigated to Google successfully',
          actions: ['Opened new tab', 'Navigated to google.com']
        },
        'search for cats': {
          success: true,
          message: 'Searched for cats on Google',
          actions: ['Opened Google', 'Entered search term "cats"', 'Submitted search']
        },
        'take screenshot': {
          success: true,
          message: 'Screenshot captured successfully',
          actions: ['Captured current page screenshot', 'Saved to gallery']
        }
      }
      
      const result = automationResults[task.toLowerCase()] || {
        success: true,
        message: `Task "${task}" has been queued for execution`,
        actions: [`Analyzed task: ${task}`, 'Prepared automation steps', 'Ready to execute']
      }
      
      return result
    } catch (error) {
      console.error('Automation error:', error)
      return {
        success: false,
        message: 'Failed to execute automation task',
        error: error.message
      }
    }
  })

  ipcMain.handle('generate-content', async (event, prompt: string, type: string) => {
    try {
      console.log('Generating content:', { prompt, type })
      
      // Simulate content generation
      await new Promise(resolve => setTimeout(resolve, 3000))
      
      let generatedContent = ''
      
      switch (type) {
        case 'website':
          generatedContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated: ${prompt}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; }
        .container { max-width: 800px; margin: 0 auto; padding: 20px; background: rgba(255,255,255,0.1); border-radius: 10px; }
        h1 { text-align: center; margin-bottom: 30px; }
        .content { line-height: 1.6; }
        .feature { background: rgba(255,255,255,0.1); padding: 15px; margin: 10px 0; border-radius: 5px; }
    </style>
</head>
<body>
    <div class="container">
        <h1>Generated Content: ${prompt}</h1>
        <div class="content">
            <div class="feature">
                <h3>🎯 Purpose</h3>
                <p>This content was generated based on your prompt: "${prompt}"</p>
            </div>
            <div class="feature">
                <h3>✨ Features</h3>
                <p>This is a sample generated website with responsive design and modern styling.</p>
            </div>
            <div class="feature">
                <h3>🚀 Next Steps</h3>
                <p>You can customize this content further or use it as a starting point for your project.</p>
            </div>
        </div>
    </div>
</body>
</html>`
          break
          
        case 'game':
          generatedContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Game: ${prompt}</title>
    <style>
        body { margin: 0; padding: 20px; background: #222; color: white; font-family: Arial, sans-serif; text-align: center; }
        #gameArea { width: 400px; height: 400px; background: #333; margin: 20px auto; border: 2px solid #555; position: relative; }
        button { padding: 10px 20px; margin: 10px; background: #007acc; color: white; border: none; border-radius: 5px; cursor: pointer; }
        button:hover { background: #0099ff; }
        #score { font-size: 24px; margin: 20px; }
    </style>
</head>
<body>
    <h1>🎮 ${prompt}</h1>
    <div id="score">Score: <span id="scoreValue">0</span></div>
    <div id="gameArea">
        <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 48px;">🎯</div>
    </div>
    <button onclick="startGame()">Start Game</button>
    <button onclick="resetGame()">Reset</button>
    
    <script>
        let score = 0;
        let gameActive = false;
        
        function startGame() {
            gameActive = true;
            document.getElementById('gameArea').style.background = '#006600';
            setTimeout(() => {
                if (gameActive) {
                    score += 10;
                    updateScore();
                    document.getElementById('gameArea').style.background = '#333';
                    gameActive = false;
                }
            }, 2000);
        }
        
        function resetGame() {
            score = 0;
            updateScore();
            gameActive = false;
            document.getElementById('gameArea').style.background = '#333';
        }
        
        function updateScore() {
            document.getElementById('scoreValue').textContent = score;
        }
        
        document.getElementById('gameArea').addEventListener('click', function() {
            if (gameActive) {
                score += 50;
                updateScore();
                this.style.background = '#FFD700';
                setTimeout(() => {
                    this.style.background = '#333';
                    gameActive = false;
                }, 500);
            }
        });
    </script>
</body>
</html>`
          break
          
        default:
          generatedContent = `Generated content for: ${prompt}\n\nThis is a sample generated content based on your request. In a full implementation, this would be created using advanced AI models.`
      }
      
      return {
        success: true,
        content: generatedContent,
        type: type,
        prompt: prompt,
        timestamp: new Date().toISOString()
      }
    } catch (error) {
      console.error('Content generation error:', error)
      return {
        success: false,
        message: 'Failed to generate content',
        error: error.message
      }
    }
  })

  // Screenshot operations
  ipcMain.handle('capture-screenshot', async () => {
    try {
      // Get the current active tab
      const activeTab = browserEngine.getActiveTab() || browserEngine.getAllTabs()[0]
      
      if (!activeTab) {
        throw new Error('No active tab found')
      }

      const screenshot = await screenshotService.captureCurrentTab(
        activeTab.id,
        activeTab.title,
        activeTab.url
      )

      // Send screenshot to all renderer processes
      const allWindows = BrowserWindow.getAllWindows()
      allWindows.forEach(window => {
        window.webContents.send('screenshot-captured', screenshot)
      })

      return screenshot
    } catch (error) {
      console.error('Failed to capture screenshot:', error)
      throw error
    }
  })

  ipcMain.handle('export-screenshot', async (event, screenshot: any, exportPath?: string) => {
    try {
      const filePath = await screenshotService.exportScreenshot(screenshot, exportPath)
      return { success: true, filePath }
    } catch (error) {
      console.error('Failed to export screenshot:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  })

  ipcMain.handle('delete-screenshot', async (event, screenshot: any) => {
    try {
      await screenshotService.deleteScreenshot(screenshot)
      return { success: true }
    } catch (error) {
      console.error('Failed to delete screenshot:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  })

  ipcMain.handle('organize-screenshots', async (event, screenshots: any[]) => {
    try {
      const organized = await screenshotService.organizeScreenshots(screenshots)
      return organized
    } catch (error) {
      console.error('Failed to organize screenshots:', error)
      return {}
    }
  })

  ipcMain.handle('pop-out-video', async (event, videoData: any) => {
    try {
      const popOutWindow = await videoPopOutManager.createPopOutWindow(videoData)
      return {
        success: true,
        windowId: popOutWindow.id
      }
    } catch (error) {
      console.error('Failed to create video pop-out:', error)
      return {
        success: false,
        error: error.message
      }
    }
  })

  // Video detection in tabs
  ipcMain.handle('detect-videos', async (event, tabId: string) => {
    try {
      const tab = browserEngine.getTab(tabId)
      if (!tab) {
        throw new Error('Tab not found')
      }
      
      const webContents = browserEngine.getTabWebContents(tabId)
      if (!webContents) {
        throw new Error('WebContents not found for tab')
      }
      
      const result = await videoDetectionService.detectVideosInPage(tabId, webContents)
      return result
    } catch (error) {
      console.error('Failed to detect videos:', error)
      return { videos: [], hasVideos: false }
    }
  })

  // Video state synchronization
  ipcMain.handle('sync-video-state', async (event, videoId: string, state: any) => {
    try {
      await videoPopOutManager.synchronizeVideoState(videoId, state)
      return { success: true }
    } catch (error) {
      console.error('Failed to sync video state:', error)
      return { success: false, error: error.message }
    }
  })

  // Get videos for tab
  ipcMain.handle('get-tab-videos', async (event, tabId: string) => {
    try {
      const videos = videoDetectionService.getVideosForTab(tabId)
      return videos
    } catch (error) {
      console.error('Failed to get tab videos:', error)
      return []
    }
  })

  // Handle video state changes from pop-out windows
  ipcMain.on('video-state-changed', (event, videoId: string, state: any) => {
    // Broadcast state change to all windows (main and other pop-outs)
    const allWindows = BrowserWindow.getAllWindows()
    allWindows.forEach(window => {
      if (window.webContents !== event.sender) {
        window.webContents.send('video-state-update', videoId, state)
      }
    })
  })

  // Platform-specific handlers
  ipcMain.handle('get-platform-info', async () => {
    const platformService = PlatformService.getInstance()
    return {
      platformInfo: platformService.getPlatformInfo(),
      uiConfig: platformService.getUIConfig(),
      keyboardShortcuts: platformService.getKeyboardShortcuts()
    }
  })

  ipcMain.handle('check-system-requirements', async () => {
    const platformService = PlatformService.getInstance()
    return await platformService.checkSystemRequirements()
  })

  ipcMain.handle('get-default-save-path', async (event, type: 'screenshots' | 'downloads' | 'generated-content') => {
    const platformService = PlatformService.getInstance()
    return platformService.getDefaultSavePath(type)
  })

  ipcMain.handle('window-control', async (event, action: 'minimize' | 'maximize' | 'close') => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (!window) return

    switch (action) {
      case 'minimize':
        window.minimize()
        break
      case 'maximize':
        if (window.isMaximized()) {
          window.unmaximize()
        } else {
          window.maximize()
        }
        break
      case 'close':
        window.close()
        break
    }
  })

  ipcMain.handle('save-file', async (event, data: Buffer | string, options: any) => {
    const fileSystemService = FileSystemService.getInstance()
    try {
      const filePath = await fileSystemService.saveFile(data, options)
      return { success: true, filePath }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  })

  // External URL handler
  ipcMain.handle('open-external', async (event, url: string) => {
    try {
      await shell.openExternal(url)
      return { success: true }
    } catch (error) {
      console.error('Failed to open external URL:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  })

  // Placeholder handlers for settings (will be implemented in later tasks)
  ipcMain.handle('get-user-preferences', async () => {
    // TODO: Implement in preferences task
    return {}
  })

  ipcMain.handle('save-user-preferences', async (event, preferences: any) => {
    // TODO: Implement in preferences task
    return true
  })
}

app.whenReady().then(() => {
  createWindow()
  setupIpcHandlers()
})

app.on('window-all-closed', () => {
  // Clean up browser engine resources
  browserEngine.cleanup()
  videoPopOutManager.cleanup()
  
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})