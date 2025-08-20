
import React, { useEffect, useState } from 'react'
import { Provider, useDispatch } from 'react-redux'
import { ThemeProvider } from 'styled-components'
import { store } from '@/store'
import { GlobalStyles } from '@/styles/GlobalStyles'
import { theme } from '@/styles/theme'
import { SimpleBrowserLayout } from '@/components/layout/SimpleBrowserLayout'
import { PlatformAdapter } from '@/components/platform/PlatformAdapter'
import { ErrorBoundary } from '@/components/error/ErrorBoundary'
import { ErrorNotificationContainer } from '@/components/error/ErrorNotificationContainer'
import { AccessibilitySettings } from '@/components/accessibility/AccessibilitySettings'
import '@/styles/accessibility.css'

const AppContent: React.FC = () => {
  const [showAccessibilitySettings, setShowAccessibilitySettings] = useState(false)

  useEffect(() => {
    console.log('AI Browser application loaded and ready')
  }, [])

  return (
    <div>
      <ErrorBoundary level="global">
        <PlatformAdapter>
          <ThemeProvider theme={theme}>
            <GlobalStyles />
            <ErrorBoundary level="feature">
              <main id="main-content" role="main">
                <SimpleBrowserLayout />
              </main>
            </ErrorBoundary>
            <ErrorNotificationContainer />
            
            {/* Accessibility Settings Modal */}
            {showAccessibilitySettings && (
              <AccessibilitySettings 
                onClose={() => setShowAccessibilitySettings(false)}
              />
            )}
          </ThemeProvider>
        </PlatformAdapter>
      </ErrorBoundary>
    </div>
  )
}

function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  )
}

export default App