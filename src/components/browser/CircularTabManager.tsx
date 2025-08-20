import React, { useState, useEffect, useCallback, useMemo } from 'react'
import styled from 'styled-components'
import { motion, AnimatePresence } from 'framer-motion'
import { Tab } from '@/types'
import { 
  calculateTabPositions, 
  TabUsageTracker, 
  updateUsageMetrics,
  type GravityPosition 
} from '@/utils/gravityAlgorithm'
import { useAccessibility, useKeyboardNavigation } from '@/hooks/useAccessibility'

interface CircularTabManagerProps {
  tabs: Tab[]
  activeTabId: string | null
  onTabSelect: (tabId: string) => void
  onTabClose: (tabId: string) => void
  onTabCreate: () => void
  gravityEnabled?: boolean
  className?: string
}

const TabBarContainer = styled.div`
  position: fixed;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  width: 80px;
  height: 80vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding: 16px 0;
  background: rgba(0, 0, 0, 0.1);
  backdrop-filter: blur(10px);
  border-radius: 40px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  z-index: 1000;

  /* High contrast mode support */
  .high-contrast-mode & {
    background: var(--accessibility-background-color);
    border: 2px solid var(--accessibility-text-color);
  }

  /* Reduced motion support */
  .reduced-motion & {
    backdrop-filter: none;
  }
`

const CircularTab = styled(motion.div)<{ isActive: boolean }>`
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  margin: 4px 0;
  background: ${props => props.isActive 
    ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    : 'rgba(255, 255, 255, 0.1)'
  };
  border: 2px solid ${props => props.isActive 
    ? '#667eea' 
    : 'rgba(255, 255, 255, 0.2)'
  };
  backdrop-filter: blur(5px);
  transition: all 0.3s ease;

  /* Focus styles for keyboard navigation */
  &:focus {
    outline: 3px solid var(--accessibility-focus-color, #0078d4);
    outline-offset: 2px;
  }

  &:hover,
  &:focus {
    transform: scale(1.1);
    background: ${props => props.isActive 
      ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      : 'rgba(255, 255, 255, 0.2)'
    };
    border-color: ${props => props.isActive ? '#667eea' : 'rgba(255, 255, 255, 0.4)'};
  }

  /* High contrast mode support */
  .high-contrast-mode & {
    background: ${props => props.isActive 
      ? 'var(--accessibility-primary-color)'
      : 'var(--accessibility-background-color)'
    } !important;
    color: ${props => props.isActive 
      ? 'var(--accessibility-background-color)'
      : 'var(--accessibility-text-color)'
    } !important;
    border: 2px solid var(--accessibility-text-color) !important;
  }

  /* Reduced motion support */
  .reduced-motion & {
    transition: none;
    backdrop-filter: none;
    
    &:hover,
    &:focus {
      transform: none;
    }
  }
`

const TabFavicon = styled.img`
  width: 24px;
  height: 24px;
  border-radius: 50%;
  object-fit: cover;
`

const TabFallback = styled.div`
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 12px;
  font-weight: bold;
`

const CloseButton = styled(motion.button)`
  position: absolute;
  top: -4px;
  right: -4px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #ff4757;
  border: 2px solid white;
  color: white;
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1001;

  &:hover {
    background: #ff3742;
    transform: scale(1.1);
  }
`

const AddTabButton = styled(motion.div)`
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  margin: 8px 0;
  background: rgba(255, 255, 255, 0.1);
  border: 2px dashed rgba(255, 255, 255, 0.3);
  color: rgba(255, 255, 255, 0.7);
  font-size: 24px;
  transition: all 0.3s ease;

  &:hover {
    transform: scale(1.1);
    background: rgba(255, 255, 255, 0.2);
    border-color: rgba(255, 255, 255, 0.5);
    color: rgba(255, 255, 255, 0.9);
  }
`

const TabTooltip = styled(motion.div)`
  position: absolute;
  right: 70px;
  background: rgba(0, 0, 0, 0.8);
  color: white;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 12px;
  white-space: nowrap;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  z-index: 1002;
  pointer-events: none;
`

export const CircularTabManager: React.FC<CircularTabManagerProps> = ({
  tabs,
  activeTabId,
  onTabSelect,
  onTabClose,
  onTabCreate,
  gravityEnabled = true,
  className
}) => {
  const [hoveredTabId, setHoveredTabId] = useState<string | null>(null)
  const [showCloseButton, setShowCloseButton] = useState<string | null>(null)
  const [tabPositions, setTabPositions] = useState<GravityPosition[]>([])
  const [usageTracker] = useState(() => new TabUsageTracker())

  // Accessibility setup
  const { ref: containerRef, announce } = useAccessibility({
    id: 'tab-manager',
    role: 'tablist',
    ariaLabel: `Tab manager with ${tabs.length} tabs`,
    keyboardHandlers: {
      'ArrowUp': (event) => {
        event.preventDefault()
        const currentIndex = sortedTabs.findIndex(tab => tab.id === activeTabId)
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : sortedTabs.length - 1
        if (sortedTabs[prevIndex]) {
          handleTabClick(sortedTabs[prevIndex].id)
        }
      },
      'ArrowDown': (event) => {
        event.preventDefault()
        const currentIndex = sortedTabs.findIndex(tab => tab.id === activeTabId)
        const nextIndex = currentIndex < sortedTabs.length - 1 ? currentIndex + 1 : 0
        if (sortedTabs[nextIndex]) {
          handleTabClick(sortedTabs[nextIndex].id)
        }
      },
      'Home': (event) => {
        event.preventDefault()
        if (sortedTabs[0]) {
          handleTabClick(sortedTabs[0].id)
        }
      },
      'End': (event) => {
        event.preventDefault()
        if (sortedTabs[sortedTabs.length - 1]) {
          handleTabClick(sortedTabs[sortedTabs.length - 1].id)
        }
      },
      'Delete': (event) => {
        event.preventDefault()
        if (activeTabId && tabs.length > 1) {
          onTabClose(activeTabId)
          announce('Tab closed', 'polite')
        }
      }
    }
  })

  // Keyboard navigation for tab items
  const tabItems = useMemo(() => 
    sortedTabs.map(tab => ({ id: tab.id, element: undefined })), 
    [sortedTabs]
  )

  const { handleKeyDown: handleTabKeyDown } = useKeyboardNavigation(tabItems, {
    orientation: 'vertical',
    wrap: true,
    onActivate: (tabId) => {
      handleTabClick(tabId)
      announce(`Switched to tab: ${sortedTabs.find(t => t.id === tabId)?.title || 'Untitled'}`, 'polite')
    }
  })

  // Calculate tab positions with gravity algorithm
  const sortedTabs = useMemo(() => {
    if (!gravityEnabled) return tabs
    
    const positions = calculateTabPositions(tabs)
    setTabPositions(positions)
    
    // Return tabs sorted by their calculated positions
    return positions
      .sort((a, b) => a.position - b.position)
      .map(pos => tabs.find(tab => tab.id === pos.tabId))
      .filter(Boolean) as Tab[]
  }, [tabs, gravityEnabled])

  // Track usage when active tab changes
  useEffect(() => {
    if (activeTabId) {
      usageTracker.startTracking(activeTabId, (timeSpent) => {
        // Update usage metrics when tab becomes inactive
        if (window.electronAPI) {
          window.electronAPI.updateTabUsage(activeTabId)
        }
      })
    }
    
    return () => {
      usageTracker.stopTracking()
    }
  }, [activeTabId, usageTracker])

  const handleTabClick = useCallback((tabId: string) => {
    // Switch tracking to new tab and update usage
    usageTracker.switchTab(tabId, (timeSpent) => {
      if (window.electronAPI) {
        window.electronAPI.updateTabUsage(tabId)
      }
    })
    
    onTabSelect(tabId)
    
    // Update usage metrics when tab is selected
    if (window.electronAPI) {
      window.electronAPI.updateTabUsage(tabId)
    }

    // Announce tab switch for screen readers
    const selectedTab = tabs.find(tab => tab.id === tabId)
    if (selectedTab) {
      announce(`Switched to tab: ${selectedTab.title || selectedTab.url}`, 'polite')
    }
  }, [onTabSelect, usageTracker, tabs, announce])

  const handleTabClose = useCallback((e: React.MouseEvent, tabId: string) => {
    e.stopPropagation()
    onTabClose(tabId)
  }, [onTabClose])

  const getFaviconUrl = (tab: Tab): string => {
    if (tab.favicon && tab.favicon !== '') {
      return tab.favicon
    }
    return ''
  }

  const getFallbackFaviconUrl = (tab: Tab): string => {
    // Fallback to Google's favicon service
    try {
      const url = new URL(tab.url)
      return `https://www.google.com/s2/favicons?domain=${url.hostname}&sz=32`
    } catch {
      return ''
    }
  }

  const getTabInitial = (tab: Tab): string => {
    if (tab.title && tab.title.length > 0) {
      return tab.title.charAt(0).toUpperCase()
    }
    try {
      const url = new URL(tab.url)
      return url.hostname.charAt(0).toUpperCase()
    } catch {
      return '?'
    }
  }

  // Animation variants for gravity-driven positioning
  const tabVariants = {
    initial: { 
      opacity: 0, 
      scale: 0, 
      y: -20 
    },
    animate: (custom: { index: number; gravityWeight: number }) => ({
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        delay: custom.index * 0.1,
        type: "spring",
        stiffness: gravityEnabled ? 400 - (custom.gravityWeight * 10) : 300,
        damping: gravityEnabled ? 20 + (custom.gravityWeight * 2) : 25,
        mass: gravityEnabled ? 0.8 + (custom.gravityWeight * 0.1) : 1
      }
    }),
    exit: {
      opacity: 0,
      scale: 0,
      x: 100,
      transition: { 
        duration: 0.3,
        ease: "easeInOut"
      }
    },
    hover: {
      scale: 1.1,
      transition: {
        type: "spring",
        stiffness: 400,
        damping: 10
      }
    },
    tap: {
      scale: 0.95,
      transition: {
        duration: 0.1
      }
    }
  }

  return (
    <TabBarContainer 
      ref={containerRef as React.RefObject<HTMLDivElement>}
      className={className}
      role="tablist"
      aria-label={`Tab manager with ${tabs.length} tabs`}
      aria-orientation="vertical"
    >
      <AnimatePresence mode="popLayout">
        {sortedTabs.map((tab, index) => {
          const position = tabPositions.find(pos => pos.tabId === tab.id)
          const gravityWeight = position?.weight || 0
          
          return (
            <CircularTab
              key={tab.id}
              isActive={tab.id === activeTabId}
              custom={{ index, gravityWeight }}
              variants={tabVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              whileHover="hover"
              whileTap="tap"
              layout
              layoutId={`tab-${tab.id}`}
              role="tab"
              tabIndex={tab.id === activeTabId ? 0 : -1}
              aria-selected={tab.id === activeTabId}
              aria-label={`Tab: ${tab.title || tab.url}${gravityEnabled && gravityWeight > 5 ? ' (frequently used)' : ''}`}
              aria-describedby={`tab-tooltip-${tab.id}`}
              onClick={() => handleTabClick(tab.id)}
              onKeyDown={handleTabKeyDown}
              onMouseEnter={() => {
                setHoveredTabId(tab.id)
                setShowCloseButton(tab.id)
              }}
              onMouseLeave={() => {
                setHoveredTabId(null)
                setShowCloseButton(null)
              }}
              onFocus={() => {
                announce(`Focused on tab: ${tab.title || tab.url}`, 'polite')
              }}
              style={{
                // Add subtle glow effect for high-gravity tabs
                boxShadow: gravityEnabled && gravityWeight > 5 
                  ? `0 0 ${Math.min(gravityWeight * 2, 20)}px rgba(102, 126, 234, 0.3)`
                  : undefined
              }}
            >
              {getFaviconUrl(tab) ? (
                <TabFavicon 
                  src={getFaviconUrl(tab)} 
                  alt={tab.title}
                  onError={(e) => {
                    // Try fallback favicon service
                    const fallbackUrl = getFallbackFaviconUrl(tab)
                    if (fallbackUrl && e.currentTarget.src !== fallbackUrl) {
                      e.currentTarget.src = fallbackUrl
                    } else {
                      // Hide the image and show fallback
                      e.currentTarget.style.display = 'none'
                    }
                  }}
                />
              ) : null}
              
              {!getFaviconUrl(tab) && (
                <TabFallback>
                  {getTabInitial(tab)}
                </TabFallback>
              )}
              
              <AnimatePresence>
                {showCloseButton === tab.id && tabs.length > 1 && (
                  <CloseButton
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0 }}
                    onClick={(e) => handleTabClose(e, tab.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        handleTabClose(e, tab.id)
                      }
                    }}
                    whileHover={{ scale: 1.2 }}
                    whileTap={{ scale: 0.9 }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Close tab: ${tab.title || tab.url}`}
                    title={`Close tab: ${tab.title || tab.url}`}
                  >
                    ×
                  </CloseButton>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {hoveredTabId === tab.id && (
                  <TabTooltip
                    id={`tab-tooltip-${tab.id}`}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.2 }}
                    role="tooltip"
                    aria-live="polite"
                  >
                    {tab.title || tab.url}
                    {gravityEnabled && gravityWeight > 5 && (
                      <span className="sr-only"> (frequently used)</span>
                    )}
                  </TabTooltip>
                )}
              </AnimatePresence>
            </CircularTab>
          )
        })}
      </AnimatePresence>

      <AddTabButton
        onClick={() => {
          onTabCreate()
          announce('New tab created', 'polite')
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onTabCreate()
            announce('New tab created', 'polite')
          }
        }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        initial={{ opacity: 0, scale: 0 }}
        animate={{ 
          opacity: 1, 
          scale: 1,
          transition: { 
            delay: sortedTabs.length * 0.1 + 0.2,
            type: "spring",
            stiffness: 300,
            damping: 25
          }
        }}
        layout
        role="button"
        tabIndex={0}
        aria-label="Create new tab"
        title="Create new tab"
      >
        +
        <span className="sr-only">Create new tab</span>
      </AddTabButton>
    </TabBarContainer>
  )
}