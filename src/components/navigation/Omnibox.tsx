import React, { useState, useRef, useEffect } from 'react'
import styled from 'styled-components'
import { useSelector, useDispatch } from 'react-redux'
import { RootState } from '@/store'
import { addTab, setActiveTab } from '@/store/slices/tabsSlice'
import { Tab } from '@/types'
import { navigationService, NavigationSuggestion } from '@/services/NavigationService'

interface OmniboxProps {
  onNavigate?: (url: string) => void
  placeholder?: string
}

// Using NavigationSuggestion from NavigationService

const OmniboxContainer = styled.div`
  position: relative;
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
`

const InputContainer = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  background: ${props => props.theme.colors.surface};
  border: 2px solid ${props => props.theme.colors.border};
  border-radius: 24px;
  padding: 8px 16px;
  transition: all 0.2s ease;

  &:focus-within {
    border-color: ${props => props.theme.colors.primary};
    box-shadow: 0 0 0 3px ${props => props.theme.colors.primary}20;
  }
`

const Input = styled.input`
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  color: ${props => props.theme.colors.text};
  font-size: 16px;
  padding: 8px 0;

  &::placeholder {
    color: ${props => props.theme.colors.textSecondary};
  }
`

const IconContainer = styled.div`
  display: flex;
  align-items: center;
  margin-right: 8px;
  color: ${props => props.theme.colors.textSecondary};
`

const SuggestionsContainer = styled.div<{ $isVisible: boolean }>`
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: ${props => props.theme.colors.surface};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: 12px;
  margin-top: 4px;
  max-height: 400px;
  overflow-y: auto;
  z-index: 1000;
  opacity: ${props => props.$isVisible ? 1 : 0};
  transform: translateY(${props => props.$isVisible ? 0 : -8}px);
  transition: all 0.2s ease;
  pointer-events: ${props => props.$isVisible ? 'auto' : 'none'};
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  visibility: ${props => props.$isVisible ? 'visible' : 'hidden'};
`

const SuggestionItem = styled.div<{ $selected: boolean }>`
  display: flex;
  align-items: center;
  padding: 12px 16px;
  cursor: pointer;
  background: ${props => props.$selected ? props.theme.colors.primaryLight : 'transparent'};
  border-bottom: 1px solid ${props => props.theme.colors.border};

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: ${props => props.theme.colors.primaryLight};
  }
`

const SuggestionIcon = styled.div`
  width: 20px;
  height: 20px;
  margin-right: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  background: ${props => props.theme.colors.background};
  font-size: 12px;
`

const SuggestionContent = styled.div`
  flex: 1;
  min-width: 0;
`

const SuggestionText = styled.div`
  color: ${props => props.theme.colors.text};
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`

const SuggestionDescription = styled.div`
  color: ${props => props.theme.colors.textSecondary};
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 2px;
`

const TypeBadge = styled.span<{ $type: string }>`
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 8px;
  background: ${props => {
    switch (props.$type) {
      case 'url': return props.theme.colors.success + '20'
      case 'search': return props.theme.colors.primary + '20'
      case 'history': return props.theme.colors.warning + '20'
      case 'bookmark': return props.theme.colors.info + '20'
      default: return props.theme.colors.border
    }
  }};
  color: ${props => {
    switch (props.$type) {
      case 'url': return props.theme.colors.success
      case 'search': return props.theme.colors.primary
      case 'history': return props.theme.colors.warning
      case 'bookmark': return props.theme.colors.info
      default: return props.theme.colors.text
    }
  }};
  margin-left: 8px;
`

export const Omnibox: React.FC<OmniboxProps> = ({ 
  onNavigate, 
  placeholder = "Search or enter URL..." 
}) => {
  const [value, setValue] = useState('')
  const [suggestions, setSuggestions] = useState<NavigationSuggestion[]>([])
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [showSuggestions, setShowSuggestions] = useState(false)
  
  const inputRef = useRef<HTMLInputElement>(null)
  const dispatch = useDispatch()
  const tabs = useSelector((state: RootState) => state.tabs.tabs)

  const generateSuggestions = (input: string): NavigationSuggestion[] => {
    return navigationService.generateSuggestions(input, tabs)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setValue(newValue)
    
    const newSuggestions = generateSuggestions(newValue)
    setSuggestions(newSuggestions)
    setShowSuggestions(newSuggestions.length > 0)
    setSelectedIndex(-1)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        if (!showSuggestions) return
        e.preventDefault()
        setSelectedIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : 0
        )
        break
      case 'ArrowUp':
        if (!showSuggestions) return
        e.preventDefault()
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : suggestions.length - 1
        )
        break
      case 'Enter':
        e.preventDefault()
        if (showSuggestions && selectedIndex >= 0) {
          handleSuggestionSelect(suggestions[selectedIndex])
        } else if (value.trim()) {
          handleNavigate(value, value)
        }
        break
      case 'Escape':
        setShowSuggestions(false)
        setSelectedIndex(-1)
        inputRef.current?.blur()
        break
    }
  }

  const handleSuggestionSelect = (suggestion: NavigationSuggestion) => {
    setValue(suggestion.text)
    setShowSuggestions(false)
    setSelectedIndex(-1)
    
    // Check if it's an open tab
    if (suggestion.type === 'tab') {
      const existingTab = tabs.find(tab => tab.url === suggestion.url)
      if (existingTab) {
        dispatch(setActiveTab(existingTab.id))
        return
      }
    }
    
    handleNavigate(suggestion.url, suggestion.text)
  }

  const handleNavigate = (url: string, title?: string) => {
    let finalUrl = url

    if (!navigationService.isValidUrl(url)) {
      // Treat as search query
      finalUrl = navigationService.createSearchUrl(url)
    } else {
      finalUrl = navigationService.normalizeUrl(url)
    }

    // Save to history
    navigationService.addToHistory(finalUrl, title || 'Loading...', '')

    // Create new tab or navigate
    if (onNavigate) {
      onNavigate(finalUrl)
    } else {
      // Create new tab
      dispatch(addTab({
        url: finalUrl,
        title: title || 'Loading...',
        favicon: '',
        usageWeight: 1,
        isActive: true
      }))
    }

    setValue('')
    setShowSuggestions(false)
    inputRef.current?.blur()
  }

  const handleFocus = () => {
    if (value.trim()) {
      const newSuggestions = generateSuggestions(value)
      setSuggestions(newSuggestions)
      setShowSuggestions(newSuggestions.length > 0)
    }
  }

  const handleBlur = () => {
    // Delay hiding suggestions to allow for clicks
    setTimeout(() => {
      setShowSuggestions(false)
      setSelectedIndex(-1)
    }, 150)
  }

  const getIconForType = (type: string) => {
    switch (type) {
      case 'url': return '🌐'
      case 'search': return '🔍'
      case 'history': return '🕒'
      case 'bookmark': return '⭐'
      case 'tab': return '📄'
      default: return '🌐'
    }
  }

  return (
    <OmniboxContainer>
      <InputContainer>
        <IconContainer>
          🔍
        </IconContainer>
        <Input
          ref={inputRef}
          type="text"
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
        />
      </InputContainer>
      
      <SuggestionsContainer $isVisible={showSuggestions}>
        {suggestions.map((suggestion, index) => (
          <SuggestionItem
            key={suggestion.id}
            $selected={index === selectedIndex}
            onClick={() => handleSuggestionSelect(suggestion)}
          >
            <SuggestionIcon>
              {suggestion.favicon ? (
                <img 
                  src={suggestion.favicon} 
                  alt="" 
                  style={{ width: '16px', height: '16px' }}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                    e.currentTarget.nextSibling!.textContent = getIconForType(suggestion.type)
                  }}
                />
              ) : (
                getIconForType(suggestion.type)
              )}
            </SuggestionIcon>
            <SuggestionContent>
              <SuggestionText>{suggestion.text}</SuggestionText>
              {suggestion.description && (
                <SuggestionDescription>{suggestion.description}</SuggestionDescription>
              )}
            </SuggestionContent>
            <TypeBadge $type={suggestion.type}>
              {suggestion.type}
            </TypeBadge>
          </SuggestionItem>
        ))}
      </SuggestionsContainer>
    </OmniboxContainer>
  )
}