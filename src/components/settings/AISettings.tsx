import React from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { selectAISettings, updatePreferenceCategory } from '../../store/slices/preferencesSlice'
import { AIAgentSettings } from '../../types/preferences'
import SettingsGroup from './SettingsGroup'
import SettingsItem from './SettingsItem'

const AISettings: React.FC = () => {
  const dispatch = useDispatch()
  const aiSettings = useSelector(selectAISettings)

  const handleAISettingsChange = (updates: Partial<AIAgentSettings>) => {
    dispatch(updatePreferenceCategory({ 
      category: 'aiAgentSettings', 
      updates 
    }) as any)
  }

  return (
    <div>
      <SettingsGroup 
        title="AI Agents" 
        description="Enable or disable individual AI agents and their capabilities"
      >
        <SettingsItem
          type="boolean"
          label="Chat Agent"
          description="Enable AI chat for webpage analysis and questions"
          value={aiSettings.chatEnabled}
          onChange={(value) => handleAISettingsChange({ chatEnabled: value })}
        />

        <SettingsItem
          type="boolean"
          label="Do Agent"
          description="Enable AI automation for browsing tasks and workflows"
          value={aiSettings.doAgentEnabled}
          onChange={(value) => handleAISettingsChange({ doAgentEnabled: value })}
        />

        <SettingsItem
          type="boolean"
          label="Make Agent"
          description="Enable AI content generation for websites and interactive elements"
          value={aiSettings.makeAgentEnabled}
          onChange={(value) => handleAISettingsChange({ makeAgentEnabled: value })}
        />
      </SettingsGroup>

      <SettingsGroup 
        title="Privacy & Processing" 
        description="Control how AI agents handle your data and where processing occurs"
      >
        <SettingsItem
          type="select"
          label="Privacy Level"
          description="Balance between functionality and privacy protection"
          value={aiSettings.privacyLevel}
          options={[
            { label: 'Strict - Local processing only', value: 'strict' },
            { label: 'Balanced - Limited cloud features', value: 'balanced' },
            { label: 'Open - Full cloud capabilities', value: 'open' }
          ]}
          onChange={(value) => handleAISettingsChange({ privacyLevel: value as 'strict' | 'balanced' | 'open' })}
        />

        <SettingsItem
          type="boolean"
          label="Cloud Services"
          description="Allow AI agents to use cloud services for enhanced capabilities"
          value={aiSettings.cloudServicesEnabled}
          onChange={(value) => handleAISettingsChange({ cloudServicesEnabled: value })}
        />
      </SettingsGroup>

      <SettingsGroup 
        title="Behavior" 
        description="Configure how AI agents interact with your browsing"
      >
        <SettingsItem
          type="boolean"
          label="Auto-Analyze Pages"
          description="Automatically analyze webpage content when you visit new pages"
          value={aiSettings.autoAnalyzePages}
          onChange={(value) => handleAISettingsChange({ autoAnalyzePages: value })}
        />

        <SettingsItem
          type="select"
          label="Context Retention"
          description="How long AI agents remember conversation context"
          value={aiSettings.contextRetention}
          options={[
            { label: 'None - No memory between sessions', value: 'none' },
            { label: 'Session - Remember during current session', value: 'session' },
            { label: 'Persistent - Remember across sessions', value: 'persistent' }
          ]}
          onChange={(value) => handleAISettingsChange({ contextRetention: value as 'session' | 'persistent' | 'none' })}
        />
      </SettingsGroup>
    </div>
  )
}

export default AISettings