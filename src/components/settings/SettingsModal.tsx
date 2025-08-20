import React, { useState, useEffect } from 'react'
import styled from 'styled-components'
import { useDispatch, useSelector } from 'react-redux'
import { X, Settings, Palette, Brain, Shield, Zap, Monitor, Download, Upload } from 'lucide-react'
import { 
  selectPreferences, 
  selectPreferencesLoading, 
  selectPreferencesError,
  initializePreferences,
  savePreferences,
  resetPreferences,
  importPreferences,
  clearError
} from '../../store/slices/preferencesSlice'
import { PreferencesCategory } from '../../types/preferences'
import ThemeSettings from './ThemeSettings'
import AISettings from './AISettings'
import PrivacySettings from './PrivacySettings'
import PerformanceSettings from './PerformanceSettings'
import CustomizationSettings from './CustomizationSettings'
import preferencesService from '../../services/PreferencesService'

const ModalOverlay = styled.div`
  position: fixed
  top: 0
  left: 0
  right: 0
  bottom: 0
  background: rgba(0, 0, 0, 0.7)
  display: flex
  align-items: center
  justify-content: center
  z-index: 1000
  backdrop-filter: blur(4px)
`

const ModalContainer = styled.div`
  background: ${props => props.theme.colors.background}
  border-radius: 12px
  width: 90vw
  max-width: 1000px
  height: 80vh
  max-height: 800px
  display: flex
  overflow: hidden
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3)
  border: 1px solid ${props => props.theme.colors.border}
`

const Sidebar = styled.div`
  width: 280px
  background: ${props => props.theme.colors.surface}
  border-right: 1px solid ${props => props.theme.colors.border}
  display: flex
  flex-direction: column
`

const SidebarHeader = styled.div`
  padding: 24px
  border-bottom: 1px solid ${props => props.theme.colors.border}
  display: flex
  align-items: center
  gap: 12px
`

const SidebarTitle = styled.h2`
  margin: 0
  font-size: 18px
  font-weight: 600
  color: ${props => props.theme.colors.text}
`

const CategoryList = styled.div`
  flex: 1
  padding: 16px 0
  overflow-y: auto
`

const CategoryItem = styled.button<{ active: boolean }>`
  width: 100%
  padding: 12px 24px
  border: none
  background: ${props => props.active ? props.theme.colors.primary + '20' : 'transparent'}
  color: ${props => props.active ? props.theme.colors.primary : props.theme.colors.text}
  text-align: left
  cursor: pointer
  display: flex
  align-items: center
  gap: 12px
  font-size: 14px
  transition: all 0.2s ease
  border-left: 3px solid ${props => props.active ? props.theme.colors.primary : 'transparent'}

  &:hover {
    background: ${props => props.theme.colors.primary + '10'}
  }
`

const CategoryIcon = styled.div`
  width: 20px
  height: 20px
  display: flex
  align-items: center
  justify-content: center
`

const CategoryInfo = styled.div`
  flex: 1
`

const CategoryName = styled.div`
  font-weight: 500
  margin-bottom: 2px
`

const CategoryDescription = styled.div`
  font-size: 12px
  opacity: 0.7
`

const Content = styled.div`
  flex: 1
  display: flex
  flex-direction: column
  overflow: hidden
`

const ContentHeader = styled.div`
  padding: 24px
  border-bottom: 1px solid ${props => props.theme.colors.border}
  display: flex
  align-items: center
  justify-content: between
`

const ContentTitle = styled.h3`
  margin: 0
  font-size: 20px
  font-weight: 600
  color: ${props => props.theme.colors.text}
  flex: 1
`

const HeaderActions = styled.div`
  display: flex
  gap: 8px
`

const ActionButton = styled.button`
  padding: 8px 12px
  border: 1px solid ${props => props.theme.colors.border}
  background: ${props => props.theme.colors.surface}
  color: ${props => props.theme.colors.text}
  border-radius: 6px
  cursor: pointer
  display: flex
  align-items: center
  gap: 6px
  font-size: 12px
  transition: all 0.2s ease

  &:hover {
    background: ${props => props.theme.colors.primary + '10'}
    border-color: ${props => props.theme.colors.primary}
  }
`

const CloseButton = styled.button`
  padding: 8px
  border: none
  background: transparent
  color: ${props => props.theme.colors.text}
  cursor: pointer
  border-radius: 6px
  display: flex
  align-items: center
  justify-content: center
  transition: all 0.2s ease

  &:hover {
    background: ${props => props.theme.colors.error + '20'}
    color: ${props => props.theme.colors.error}
  }
`

const ContentBody = styled.div`
  flex: 1
  padding: 24px
  overflow-y: auto
`

const ErrorMessage = styled.div`
  background: ${props => props.theme.colors.error + '20'}
  color: ${props => props.theme.colors.error}
  padding: 12px
  border-radius: 6px
  margin-bottom: 16px
  display: flex
  align-items: center
  gap: 8px
`

const LoadingSpinner = styled.div`
  display: flex
  align-items: center
  justify-content: center
  padding: 40px
  color: ${props => props.theme.colors.text}
`

const HiddenFileInput = styled.input`
  display: none
`

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
}

const CATEGORIES: PreferencesCategory[] = [
  {
    id: 'theme',
    name: 'Appearance',
    icon: 'palette',
    description: 'Theme, colors, and visual settings'
  },
  {
    id: 'customization',
    name: 'Customization',
    icon: 'monitor',
    description: 'Layout and interface preferences'
  },
  {
    id: 'ai',
    name: 'AI Agents',
    icon: 'brain',
    description: 'AI features and behavior settings'
  },
  {
    id: 'privacy',
    name: 'Privacy',
    icon: 'shield',
    description: 'Data collection and privacy controls'
  },
  {
    id: 'performance',
    name: 'Performance',
    icon: 'zap',
    description: 'Memory and performance optimization'
  }
]

const CATEGORY_ICONS = {
  palette: Palette,
  monitor: Monitor,
  brain: Brain,
  shield: Shield,
  zap: Zap,
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const dispatch = useDispatch()
  const preferences = useSelector(selectPreferences)
  const loading = useSelector(selectPreferencesLoading)
  const error = useSelector(selectPreferencesError)
  
  const [activeCategory, setActiveCategory] = useState('theme')
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      dispatch(initializePreferences() as any)
    }
  }, [isOpen, dispatch])

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        dispatch(clearError())
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [error, dispatch])

  const handleExportPreferences = async () => {
    try {
      const exportData = await preferencesService.exportPreferences()
      const blob = new Blob([exportData], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `ai-browser-preferences-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Failed to export preferences:', err)
    }
  }

  const handleImportPreferences = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const jsonData = e.target?.result as string
          dispatch(importPreferences(jsonData) as any)
        } catch (err) {
          console.error('Failed to import preferences:', err)
        }
      }
      reader.readAsText(file)
    }
  }

  const handleResetPreferences = () => {
    if (window.confirm('Are you sure you want to reset all preferences to default values? This action cannot be undone.')) {
      dispatch(resetPreferences() as any)
    }
  }

  const renderCategoryContent = () => {
    switch (activeCategory) {
      case 'theme':
        return <ThemeSettings />
      case 'customization':
        return <CustomizationSettings />
      case 'ai':
        return <AISettings />
      case 'privacy':
        return <PrivacySettings />
      case 'performance':
        return <PerformanceSettings />
      default:
        return <div>Category not found</div>
    }
  }

  if (!isOpen) return null

  return (
    <ModalOverlay onClick={onClose}>
      <ModalContainer onClick={(e) => e.stopPropagation()}>
        <Sidebar>
          <SidebarHeader>
            <Settings size={20} />
            <SidebarTitle>Settings</SidebarTitle>
          </SidebarHeader>
          
          <CategoryList>
            {CATEGORIES.map((category) => {
              const IconComponent = CATEGORY_ICONS[category.icon as keyof typeof CATEGORY_ICONS]
              return (
                <CategoryItem
                  key={category.id}
                  active={activeCategory === category.id}
                  onClick={() => setActiveCategory(category.id)}
                >
                  <CategoryIcon>
                    <IconComponent size={16} />
                  </CategoryIcon>
                  <CategoryInfo>
                    <CategoryName>{category.name}</CategoryName>
                    <CategoryDescription>{category.description}</CategoryDescription>
                  </CategoryInfo>
                </CategoryItem>
              )
            })}
          </CategoryList>
        </Sidebar>

        <Content>
          <ContentHeader>
            <ContentTitle>
              {CATEGORIES.find(c => c.id === activeCategory)?.name || 'Settings'}
            </ContentTitle>
            
            <HeaderActions>
              <ActionButton onClick={() => fileInputRef.current?.click()}>
                <Upload size={14} />
                Import
              </ActionButton>
              <ActionButton onClick={handleExportPreferences}>
                <Download size={14} />
                Export
              </ActionButton>
              <ActionButton onClick={handleResetPreferences}>
                Reset All
              </ActionButton>
            </HeaderActions>
            
            <CloseButton onClick={onClose}>
              <X size={20} />
            </CloseButton>
          </ContentHeader>

          <ContentBody>
            {error && (
              <ErrorMessage>
                <Shield size={16} />
                {error}
              </ErrorMessage>
            )}
            
            {loading ? (
              <LoadingSpinner>Loading preferences...</LoadingSpinner>
            ) : (
              renderCategoryContent()
            )}
          </ContentBody>
        </Content>

        <HiddenFileInput
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleImportPreferences}
        />
      </ModalContainer>
    </ModalOverlay>
  )
}

export default SettingsModal