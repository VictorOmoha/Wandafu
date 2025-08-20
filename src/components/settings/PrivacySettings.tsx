import React from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { selectPrivacySettings, updatePreferenceCategory } from '../../store/slices/preferencesSlice'
import { PrivacySettings as PrivacySettingsType } from '../../types/preferences'
import SettingsGroup from './SettingsGroup'
import SettingsItem from './SettingsItem'

const PrivacySettings: React.FC = () => {
  const dispatch = useDispatch()
  const privacySettings = useSelector(selectPrivacySettings)

  const handlePrivacyChange = (updates: Partial<PrivacySettingsType>) => {
    dispatch(updatePreferenceCategory({ 
      category: 'privacy', 
      updates 
    }) as any)
  }

  return (
    <div>
      <SettingsGroup 
        title="Data Collection" 
        description="Control what data is collected and how it's used"
      >
        <SettingsItem
          type="boolean"
          label="Data Collection"
          description="Allow collection of usage data to improve the browser experience"
          value={privacySettings.dataCollection}
          onChange={(value) => handlePrivacyChange({ dataCollection: value })}
        />

        <SettingsItem
          type="boolean"
          label="Analytics"
          description="Send anonymous usage analytics to help improve features"
          value={privacySettings.analyticsEnabled}
          onChange={(value) => handlePrivacyChange({ analyticsEnabled: value })}
        />

        <SettingsItem
          type="boolean"
          label="Crash Reporting"
          description="Automatically send crash reports to help fix bugs"
          value={privacySettings.crashReporting}
          onChange={(value) => handlePrivacyChange({ crashReporting: value })}
        />
      </SettingsGroup>

      <SettingsGroup 
        title="Data Storage" 
        description="Control how and where your data is stored"
      >
        <SettingsItem
          type="boolean"
          label="Local Storage Only"
          description="Store all data locally and never sync to cloud services"
          value={privacySettings.localStorageOnly}
          onChange={(value) => handlePrivacyChange({ localStorageOnly: value })}
        />

        <SettingsItem
          type="boolean"
          label="Clear Data on Exit"
          description="Automatically clear browsing data when closing the browser"
          value={privacySettings.clearDataOnExit}
          onChange={(value) => handlePrivacyChange({ clearDataOnExit: value })}
        />
      </SettingsGroup>

      <SettingsGroup 
        title="Browsing" 
        description="Privacy settings for your browsing experience"
      >
        <SettingsItem
          type="boolean"
          label="Incognito by Default"
          description="Always open new tabs in incognito mode for maximum privacy"
          value={privacySettings.incognitoByDefault}
          onChange={(value) => handlePrivacyChange({ incognitoByDefault: value })}
        />
      </SettingsGroup>
    </div>
  )
}

export default PrivacySettings