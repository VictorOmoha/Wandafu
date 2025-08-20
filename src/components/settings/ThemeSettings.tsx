import React from 'react'
import styled from 'styled-components'
import { useDispatch, useSelector } from 'react-redux'
import { selectThemeSettings, updatePreferenceCategory } from '../../store/slices/preferencesSlice'
import { ThemeSettings as ThemeSettingsType } from '../../types/preferences'
import SettingsGroup from './SettingsGroup'
import SettingsItem from './SettingsItem'

const ColorPreview = styled.div<{ color: string }>`
  width: 24px
  height: 24px
  border-radius: 50%
  background: ${props => props.color}
  border: 2px solid ${props => props.theme.colors.border}
  cursor: pointer
  transition: transform 0.2s ease

  &:hover {
    transform: scale(1.1)
  }
`

const ColorGrid = styled.div`
  display: grid
  grid-template-columns: repeat(auto-fit, minmax(32px, 1fr))
  gap: 8px
  max-width: 300px
`

const ACCENT_COLORS = [
  '#3b82f6', // Blue
  '#10b981', // Green
  '#f59e0b', // Yellow
  '#ef4444', // Red
  '#8b5cf6', // Purple
  '#06b6d4', // Cyan
  '#f97316', // Orange
  '#84cc16', // Lime
  '#ec4899', // Pink
  '#6b7280', // Gray
]

const ThemeSettings: React.FC = () => {
  const dispatch = useDispatch()
  const themeSettings = useSelector(selectThemeSettings)

  const handleThemeChange = (updates: Partial<ThemeSettingsType>) => {
    dispatch(updatePreferenceCategory({ 
      category: 'theme', 
      updates 
    }) as any)
  }

  return (
    <div>
      <SettingsGroup title="Theme Mode" description="Choose your preferred color scheme">
        <SettingsItem
          type="select"
          label="Color Scheme"
          value={themeSettings.mode}
          options={[
            { label: 'Light', value: 'light' },
            { label: 'Dark', value: 'dark' },
            { label: 'Auto (System)', value: 'auto' }
          ]}
          onChange={(value) => handleThemeChange({ mode: value as 'light' | 'dark' | 'auto' })}
        />
      </SettingsGroup>

      <SettingsGroup title="Colors" description="Customize the accent color and appearance">
        <SettingsItem
          type="custom"
          label="Accent Color"
          description="Choose your preferred accent color"
        >
          <ColorGrid>
            {ACCENT_COLORS.map((color) => (
              <ColorPreview
                key={color}
                color={color}
                onClick={() => handleThemeChange({ accentColor: color })}
                style={{
                  border: themeSettings.accentColor === color ? '3px solid white' : '2px solid #333',
                  boxShadow: themeSettings.accentColor === color ? '0 0 0 2px #333' : 'none'
                }}
              />
            ))}
          </ColorGrid>
        </SettingsItem>

        <SettingsItem
          type="color"
          label="Custom Accent Color"
          value={themeSettings.accentColor}
          onChange={(value) => handleThemeChange({ accentColor: value })}
        />
      </SettingsGroup>

      <SettingsGroup title="Typography" description="Font and text appearance settings">
        <SettingsItem
          type="select"
          label="Font Size"
          value={themeSettings.fontSize}
          options={[
            { label: 'Small', value: 'small' },
            { label: 'Medium', value: 'medium' },
            { label: 'Large', value: 'large' }
          ]}
          onChange={(value) => handleThemeChange({ fontSize: value as 'small' | 'medium' | 'large' })}
        />

        <SettingsItem
          type="select"
          label="Font Family"
          value={themeSettings.fontFamily}
          options={[
            { label: 'System Default', value: 'system' },
            { label: 'Monospace', value: 'monospace' },
            { label: 'Serif', value: 'serif' }
          ]}
          onChange={(value) => handleThemeChange({ fontFamily: value as 'system' | 'monospace' | 'serif' })}
        />
      </SettingsGroup>

      <SettingsGroup title="Interface" description="Visual interface preferences">
        <SettingsItem
          type="select"
          label="Border Radius"
          value={themeSettings.borderRadius}
          options={[
            { label: 'None', value: 'none' },
            { label: 'Small', value: 'small' },
            { label: 'Medium', value: 'medium' },
            { label: 'Large', value: 'large' }
          ]}
          onChange={(value) => handleThemeChange({ borderRadius: value as 'none' | 'small' | 'medium' | 'large' })}
        />

        <SettingsItem
          type="boolean"
          label="Enable Animations"
          description="Show smooth transitions and animations throughout the interface"
          value={themeSettings.animations}
          onChange={(value) => handleThemeChange({ animations: value })}
        />
      </SettingsGroup>
    </div>
  )
}

export default ThemeSettings