import React from 'react'
import { MinimalBrowserLayout } from './components/layout/MinimalBrowserLayout'

// Minimal app without complex services for testing
function MinimalApp() {
  return (
    <div style={{ height: '100vh', width: '100vw' }}>
      <MinimalBrowserLayout />
    </div>
  )
}

export default MinimalApp