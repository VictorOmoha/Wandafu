import React, { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'

// Extend HTMLElement to include webview properties
declare global {
  namespace JSX {
    interface IntrinsicElements {
      webview: React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        src?: string
        partition?: string
        allowpopups?: boolean
        nodeintegration?: boolean
        plugins?: boolean
        preload?: string
        httpreferrer?: string
        useragent?: string
        disablewebsecurity?: boolean
        webpreferences?: string
      }
    }
  }
}

interface WebViewProps {
  tabId: string
  url: string
  isActive: boolean
  onNavigate?: (url: string) => void
  onTitleChange?: (title: string) => void
  onFaviconChange?: (favicon: string) => void
}

const WebViewContainer = styled.div<{ $isActive: boolean }>`
  width: 100%;
  height: 100%;
  display: ${props => props.$isActive ? 'block' : 'none'};
  position: relative;
  background: ${props => props.theme.colors.background};
`

const WebViewFrame = styled.div`
  width: 100%;
  height: 100%;
  border: none;
  background: white;
  border-radius: 4px;
  overflow: hidden;
`

const LoadingOverlay = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: ${props => props.theme.colors.background};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${props => props.theme.colors.text};
  font-size: 16px;
`

const ErrorOverlay = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: ${props => props.theme.colors.background};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: ${props => props.theme.colors.error};
  text-align: center;
  padding: 20px;
`

const RetryButton = styled.button`
  margin-top: 16px;
  padding: 8px 16px;
  background: ${props => props.theme.colors.accent};
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  
  &:hover {
    background: ${props => props.theme.colors.accentHover};
  }
`

export const WebView: React.FC<WebViewProps> = ({
  tabId,
  url,
  isActive,
  onNavigate,
  onTitleChange,
  onFaviconChange
}) => {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [canGoBack, setCanGoBack] = useState(false)
  const [canGoForward, setCanGoForward] = useState(false)
  const webviewRef = useRef<any>(null)

  useEffect(() => {
    if (!url || !isActive) return

    console.log('🔄 WebView URL changed to:', url)
    setIsLoading(true)
    setError(null)

    let urlToLoad = url

    // Ensure URL has protocol
    if (urlToLoad && !urlToLoad.startsWith('http')) {
      urlToLoad = `https://${urlToLoad}`
    }

    console.log('🔄 Final URL to load:', urlToLoad)

    // Update webview src if it exists and URL is different
    if (webviewRef.current) {
      if (webviewRef.current.src !== urlToLoad) {
        console.log('🔄 Updating webview src from', webviewRef.current.src, 'to', urlToLoad)
        webviewRef.current.src = urlToLoad
      } else {
        console.log('🔄 URL unchanged, not updating webview')
        setIsLoading(false) // Don't show loading if URL hasn't changed
      }
    }

    // Update tab info immediately for better UX
    if (urlToLoad) {
      try {
        const urlObj = new URL(urlToLoad)
        const domain = urlObj.hostname.replace('www.', '')
        
        // Update title based on the site
        if (urlToLoad.includes('google.com/search')) {
          const searchParams = new URLSearchParams(urlObj.search)
          const query = searchParams.get('q')
          onTitleChange?.(query ? `Search: ${query}` : 'Google Search')
        } else {
          onTitleChange?.(domain)
        }
        
        // Get favicon
        const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=32`
        onFaviconChange?.(faviconUrl)
      } catch (e) {
        onTitleChange?.('New Tab')
      }
    }
  }, [url, isActive, onTitleChange, onFaviconChange])

  // Cleanup effect
  useEffect(() => {
    return () => {
      if (webviewRef.current) {
        webviewRef.current.remove()
        webviewRef.current = null
      }
    }
  }, [])

  const setupWebviewListeners = (webview: any) => {
    if (!webview) {
      console.error('❌ No webview element provided to setupWebviewListeners')
      setError('Webview element not available')
      return
    }

    console.log('🔧 Setting up webview listeners for:', url)
    
    // Check if webview has the required methods
    if (typeof webview.addEventListener !== 'function') {
      console.error('❌ Webview element does not support addEventListener')
      setError('Webview not properly initialized')
      return
    }

    // Loading events
    webview.addEventListener('did-start-loading', () => {
      console.log('✅ Webview started loading:', url)
      setIsLoading(true)
      setError(null)
    })

    webview.addEventListener('did-stop-loading', () => {
      console.log('✅ Webview stopped loading:', url)
      setIsLoading(false)
    })

    webview.addEventListener('dom-ready', () => {
      console.log('✅ Webview DOM ready for:', url)
      setIsLoading(false)
      setError(null)
      
      // Update navigation state
      try {
        setCanGoBack(webview.canGoBack())
        setCanGoForward(webview.canGoForward())
      } catch (e) {
        console.warn('Could not update navigation state:', e)
      }
      
      // Get page title
      webview.executeJavaScript('document.title')
        .then((title: string) => {
          console.log('✅ Got page title:', title)
          if (title && title.trim()) {
            onTitleChange?.(title)
          }
        })
        .catch((e: any) => {
          console.warn('Could not get page title:', e)
        })
      
      // Get favicon
      webview.executeJavaScript(`
        const favicon = document.querySelector('link[rel*="icon"]') || 
                       document.querySelector('link[rel="shortcut icon"]') ||
                       document.querySelector('link[rel="apple-touch-icon"]')
        favicon ? favicon.href : null
      `)
        .then((favicon: string) => {
          if (favicon) {
            console.log('✅ Got favicon:', favicon)
            onFaviconChange?.(favicon)
          }
        })
        .catch((e: any) => {
          console.warn('Could not get favicon:', e)
        })
    })

    webview.addEventListener('did-fail-load', (event: any) => {
      console.error('❌ Webview failed to load:', url, 'Error:', event.errorCode, event.errorDescription)
      setIsLoading(false)
      
      // Don't show error for cancelled loads or minor errors
      if (event.errorCode === -3) {
        console.log('Load was aborted (user navigated away)')
        return // ERR_ABORTED
      }
      
      setError(`Failed to load website (Error ${event.errorCode}): ${event.errorDescription}`)
    })

    webview.addEventListener('did-fail-provisional-load', (event: any) => {
      console.error('❌ Webview failed provisional load:', url, 'Error:', event.errorCode, event.errorDescription)
      setIsLoading(false)
      setError(`Cannot reach website: ${event.errorDescription}`)
    })

    // Navigation events
    webview.addEventListener('will-navigate', (event: any) => {
      console.log('Will navigate to:', event.url)
      if (event.url !== url && onNavigate) {
        onNavigate(event.url)
      }
    })

    webview.addEventListener('did-navigate', (event: any) => {
      console.log('Did navigate to:', event.url)
      setCanGoBack(webview.canGoBack())
      setCanGoForward(webview.canGoForward())
    })

    webview.addEventListener('did-navigate-in-page', (event: any) => {
      console.log('Did navigate in page:', event.url)
      setCanGoBack(webview.canGoBack())
      setCanGoForward(webview.canGoForward())
    })

    // New window events
    webview.addEventListener('new-window', (event: any) => {
      console.log('New window requested:', event.url)
      // Open in external browser
      if (window.electronAPI) {
        window.electronAPI.openExternal(event.url)
      } else {
        window.open(event.url, '_blank', 'noopener,noreferrer')
      }
    })

    // Console messages (for debugging)
    webview.addEventListener('console-message', (event: any) => {
      console.log('WebView console:', event.message)
    })
  }

  const handleRetry = () => {
    if (webviewRef.current && url) {
      setIsLoading(true)
      setError(null)
      webviewRef.current.reload()
    }
  }

  const handleGoBack = () => {
    if (webviewRef.current && canGoBack) {
      webviewRef.current.goBack()
    }
  }

  const handleGoForward = () => {
    if (webviewRef.current && canGoForward) {
      webviewRef.current.goForward()
    }
  }

  const handleOpenInNewWindow = () => {
    if (url) {
      if (window.electronAPI) {
        window.electronAPI.openExternal(url)
      } else {
        window.open(url, '_blank', 'noopener,noreferrer')
      }
    }
  }

  if (!url) {
    return (
      <WebViewContainer $isActive={isActive}>
        <LoadingOverlay>
          No URL provided
        </LoadingOverlay>
      </WebViewContainer>
    )
  }

  let urlToLoad = url
  if (urlToLoad && !urlToLoad.startsWith('http')) {
    urlToLoad = `https://${urlToLoad}`
  }

  return (
    <WebViewContainer $isActive={isActive}>
      <WebViewFrame>
        {/* Navigation Controls */}
        {isActive && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '32px',
            background: 'rgba(0,0,0,0.1)',
            display: 'flex',
            alignItems: 'center',
            padding: '0 8px',
            gap: '4px',
            zIndex: 1000,
            borderBottom: '1px solid rgba(0,0,0,0.1)'
          }}>
            <button
              onClick={handleGoBack}
              disabled={!canGoBack}
              style={{
                padding: '4px 8px',
                fontSize: '12px',
                background: canGoBack ? '#007acc' : '#ccc',
                color: 'white',
                border: 'none',
                borderRadius: '3px',
                cursor: canGoBack ? 'pointer' : 'not-allowed'
              }}
            >
              ←
            </button>
            <button
              onClick={handleGoForward}
              disabled={!canGoForward}
              style={{
                padding: '4px 8px',
                fontSize: '12px',
                background: canGoForward ? '#007acc' : '#ccc',
                color: 'white',
                border: 'none',
                borderRadius: '3px',
                cursor: canGoForward ? 'pointer' : 'not-allowed'
              }}
            >
              →
            </button>
            <button
              onClick={handleRetry}
              style={{
                padding: '4px 8px',
                fontSize: '12px',
                background: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '3px',
                cursor: 'pointer'
              }}
            >
              ↻
            </button>
          </div>
        )}

        {/* Webview - Use JSX webview element directly */}
        <webview
          ref={(webview) => {
            if (webview && webview !== webviewRef.current) {
              console.log('🔧 Webview ref updated for:', urlToLoad)
              webviewRef.current = webview
              setupWebviewListeners(webview)
            }
          }}
          src={urlToLoad}
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            paddingTop: isActive ? '32px' : '0'
          }}
          allowpopups={true}
          disablewebsecurity={true}
          webpreferences="allowRunningInsecureContent=true"
        />
      </WebViewFrame>

      {isLoading && (
        <LoadingOverlay>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ marginBottom: '16px', fontSize: '18px' }}>🌐</div>
            <div>Loading {url}...</div>
          </div>
        </LoadingOverlay>
      )}

      {error && (
        <ErrorOverlay>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
          <div style={{ fontSize: '18px', marginBottom: '12px' }}>Unable to Load Website</div>
          <div style={{ fontSize: '14px', marginBottom: '8px', opacity: 0.8 }}>
            {error}
          </div>
          <div style={{ fontSize: '12px', marginBottom: '20px', opacity: 0.6 }}>
            URL: {url}
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <RetryButton onClick={handleRetry}>
              🔄 Retry
            </RetryButton>
            <RetryButton onClick={handleOpenInNewWindow} style={{ background: '#28a745' }}>
              🌐 Open Externally
            </RetryButton>
          </div>
          <div style={{ 
            marginTop: '16px', 
            fontSize: '12px', 
            opacity: 0.8,
            textAlign: 'center',
            lineHeight: '1.4'
          }}>
            <strong>Network Error:</strong> Unable to connect to the website.
            <br />
            Check your internet connection or try again later.
          </div>
        </ErrorOverlay>
      )}
    </WebViewContainer>
  )
}