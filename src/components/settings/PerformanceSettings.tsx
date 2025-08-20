import React from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { selectPerformanceSettings, updatePreferenceCategory } from '../../store/slices/preferencesSlice'
import { PerformanceSettings as PerformanceSettingsType } from '../../types/preferences'
import SettingsGroup from './SettingsGroup'
import SettingsItem from './SettingsItem'

const PerformanceSettings: React.FC = () => {
  const dispatch = useDispatch()
  const performanceSettings = useSelector(selectPerformanceSettings)

  const handlePerformanceChange = (updates: Partial<PerformanceSettingsType>) => {
    dispatch(updatePreferenceCategory({ 
      category: 'performance', 
      updates 
    }) as any)
  }

  return (
    <div>
      <SettingsGroup 
        title="Memory Management" 
        description="Control how the browser manages memory and system resources"
      >
        <SettingsItem
          type="boolean"
          label="Tab Suspension"
          description="Automatically suspend inactive tabs to save memory"
          value={performanceSettings.tabSuspension}
          onChange={(value) => handlePerformanceChange({ tabSuspension: value })}
        />

        <SettingsItem
          type="range"
          label="Suspension Timeout"
          description="Minutes of inactivity before tabs are suspended"
          value={performanceSettings.suspensionTimeout}
          min={5}
          max={120}
          step={5}
          onChange={(value) => handlePerformanceChange({ suspensionTimeout: value })}
        />

        <SettingsItem
          type="range"
          label="Max Active Tabs"
          description="Maximum number of tabs that can remain active simultaneously"
          value={performanceSettings.maxActiveTabs}
          min={3}
          max={50}
          step={1}
          onChange={(value) => handlePerformanceChange({ maxActiveTabs: value })}
        />

        <SettingsItem
          type="boolean"
          label="Memory Optimization"
          description="Enable aggressive memory optimization techniques"
          value={performanceSettings.memoryOptimization}
          onChange={(value) => handlePerformanceChange({ memoryOptimization: value })}
        />
      </SettingsGroup>

      <SettingsGroup 
        title="Loading & Rendering" 
        description="Optimize page loading and rendering performance"
      >
        <SettingsItem
          type="boolean"
          label="Preload Pages"
          description="Preload linked pages in the background for faster navigation"
          value={performanceSettings.preloadPages}
          onChange={(value) => handlePerformanceChange({ preloadPages: value })}
        />

        <SettingsItem
          type="boolean"
          label="Hardware Acceleration"
          description="Use GPU acceleration for rendering and animations"
          value={performanceSettings.hardwareAcceleration}
          onChange={(value) => handlePerformanceChange({ hardwareAcceleration: value })}
        />
      </SettingsGroup>
    </div>
  )
}

export default PerformanceSettings