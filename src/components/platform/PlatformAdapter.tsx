import React, { ReactNode } from 'react'

interface PlatformAdapterProps {
  children: ReactNode
}

export const PlatformAdapter: React.FC<PlatformAdapterProps> = ({ children }) => {
  // Simplified platform adapter - just passes through children
  return <>{children}</>
}