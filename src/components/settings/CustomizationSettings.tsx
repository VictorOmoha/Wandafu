import React from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { selectUICustomizations, selectPreferences, updatePreferenceCategory } from '../../store/slices/preferencesSlice'
import { UICustomizations } from '../../types/preferences'
import SettingsGroup from './SettingsGroup'
import SettingsItem from './SettingsItem'

const CustomizationSettings: React.FC = () => {
  const dispatch = useDispatch()
  const customizations = useSelector(selectUICustomizations)
  const preferences = useSelector(selectPreferences)

  const handleCustomizationChange = (updates: Partial<UICustomizations>) => {
    dispatch(updatePreferenceCategory({ 
      category: 'customizations', 
      updates 
    }) as any)
  }

  const handleWallpaperChange = (wallpaperSource: string) => {
    dispatch(updatePreferenceCategory({ 
      category: 'wallpaperSource', 
      updates: wallpaperSource 
    }) as any)
  }

  const handleGravityToggle = (gravityEnabled: boolean) => {
    dispatch(updatePreferenceCategory({ 
      category: 'gravityEnabled', 
      updates: gravityEnabled 
    }) as any)
  }

  return (
    <div>
      <SettingsGroup 
        title="Layout" 
        description="Customize the position and arrangement of interface elements"
      >
        <SettingsItem
          type="select"
          label="Sidebar Position"
          description="Choose which side to display the tools sidebar"
          value={customizations.sidebarPosition}
          options={[
            { label: 'Left', value: 'left' },
            { label: 'Right', value: 'right' }
          ]}
          onChange={(value) => handleCustomizationChange({ sidebarPosition: value as 'left' | 'right' })}
        />

        <SettingsItem
          type="select"
          label="Tab Bar Position"
          description="Choose which side to display the circular tab bar"
          value={customizations.tabBarPosition}
          options={[
            { label: 'Left', value: 'left' },
            { label: 'Right', value: 'right' }
          ]}
          onChange={(value) => handleCustomizationChange({ tabBarPosition: value as 'left' | 'right' })}
        />

        <SettingsItem
          type="boolean"
          label="Compact Mode"
          description="Use smaller interface elements to save space"
          value={customizations.compactMode}
          onChange={(value) => handleCustomizationChange({ compactMode: value })}
        />
      </SettingsGroup>

      <SettingsGroup 
        title="Tabs" 
        description="Customize tab appearance and behavior"
      >
        <SettingsItem
          type="select"
          label="Circular Tab Size"
          description="Size of the circular tab icons"
          value={customizations.circularTabSize}
          options={[
            { label: 'Small', value: 'small' },
            { label: 'Medium', value: 'medium' },
            { label: 'Large', value: 'large' }
          ]}
          onChange={(value) => handleCustomizationChange({ circularTabSize: value as 'small' | 'medium' | 'large' })}
        />

        <SettingsItem
          type="boolean"
          label="Show Favicons"
          description="Display website icons in tabs and favorites"
          value={customizations.showFavicons}
          onChange={(value) => handleCustomizationChange({ showFavicons: value })}
        />

        <SettingsItem
          type="boolean"
          label="Tab Previews"
          description="Show webpage previews when hovering over tabs"
          value={customizations.showTabPreviews}
          onChange={(value) => handleCustomizationChange({ showTabPreviews: value })}
        />

        <SettingsItem
          type="boolean"
          label="Gravity-Driven Positioning"
          description="Automatically arrange tabs based on usage frequency"
          value={preferences.gravityEnabled}
          onChange={handleGravityToggle}
        />
      </SettingsGroup>

      <SettingsGroup 
        title="Start Page" 
        description="Customize the appearance of your start page"
      >
        <SettingsItem
          type="select"
          label="Wallpaper Source"
          description="Choose the background for your start page"
          value={preferences.wallpaperSource}
          options={[
            { label: 'Desktop Wallpaper', value: 'desktop' },
            { label: 'Custom Image', value: 'custom' },
            { label: 'Default Background', value: 'default' }
          ]}
          onChange={handleWallpaperChange}
        />

        {preferences.wallpaperSource === 'custom' && (
          <SettingsItem
            type="file"
            label="Custom Wallpaper"
            description="Select a custom image for your start page background"
            accept="image/*"
            onChange={(file) => {
              // Handle custom wallpaper file upload
              console.log('Custom wallpaper selected:', file)
            }}
          />
        )}
      </SettingsGroup>

      <SettingsGroup 
        title="Animations" 
        description="Control visual effects and transitions"
      >
        <SettingsItem
          type="boolean"
          label="Enable Animations"
          description="Show smooth transitions and visual effects throughout the interface"
          value={customizations.animationsEnabled}
          onChange={(value) => handleCustomizationChange({ animationsEnabled: value })}
        />
      </SettingsGroup>
    </div>
  )
}

export default CustomizationSettings