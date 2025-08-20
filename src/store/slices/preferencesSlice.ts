import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit'
import { UserPreferences, DEFAULT_PREFERENCES } from '../../types/preferences'
import preferencesService from '../../services/PreferencesService'

interface PreferencesState {
  preferences: UserPreferences
  loading: boolean
  error: string | null
  initialized: boolean
}

const initialState: PreferencesState = {
  preferences: { ...DEFAULT_PREFERENCES },
  loading: false,
  error: null,
  initialized: false,
}

// Async thunks
export const initializePreferences = createAsyncThunk(
  'preferences/initialize',
  async () => {
    await preferencesService.initialize()
    return preferencesService.getPreferences()
  }
)

export const loadPreferences = createAsyncThunk(
  'preferences/load',
  async () => {
    return await preferencesService.loadPreferences()
  }
)

export const savePreferences = createAsyncThunk(
  'preferences/save',
  async (preferences: Partial<UserPreferences>) => {
    await preferencesService.savePreferences(preferences)
    return preferencesService.getPreferences()
  }
)

export const updatePreferenceCategory = createAsyncThunk(
  'preferences/updateCategory',
  async ({ category, updates }: { category: keyof UserPreferences; updates: any }) => {
    await preferencesService.updatePreference(category, updates)
    return preferencesService.getPreferences()
  }
)

export const resetPreferences = createAsyncThunk(
  'preferences/reset',
  async () => {
    await preferencesService.resetPreferences()
    return preferencesService.getPreferences()
  }
)

export const resetPreferenceCategory = createAsyncThunk(
  'preferences/resetCategory',
  async (category: keyof UserPreferences) => {
    await preferencesService.resetCategory(category)
    return preferencesService.getPreferences()
  }
)

export const importPreferences = createAsyncThunk(
  'preferences/import',
  async (jsonData: string) => {
    await preferencesService.importPreferences(jsonData)
    return preferencesService.getPreferences()
  }
)

export const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {
    setPreferences: (state, action: PayloadAction<UserPreferences>) => {
      state.preferences = action.payload
    },
    updateLocalPreferences: (state, action: PayloadAction<Partial<UserPreferences>>) => {
      state.preferences = { ...state.preferences, ...action.payload }
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Initialize preferences
      .addCase(initializePreferences.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(initializePreferences.fulfilled, (state, action) => {
        state.loading = false
        state.preferences = action.payload
        state.initialized = true
      })
      .addCase(initializePreferences.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Failed to initialize preferences'
      })
      
      // Load preferences
      .addCase(loadPreferences.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(loadPreferences.fulfilled, (state, action) => {
        state.loading = false
        state.preferences = action.payload
      })
      .addCase(loadPreferences.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Failed to load preferences'
      })
      
      // Save preferences
      .addCase(savePreferences.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(savePreferences.fulfilled, (state, action) => {
        state.loading = false
        state.preferences = action.payload
      })
      .addCase(savePreferences.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Failed to save preferences'
      })
      
      // Update category
      .addCase(updatePreferenceCategory.fulfilled, (state, action) => {
        state.preferences = action.payload
      })
      
      // Reset preferences
      .addCase(resetPreferences.fulfilled, (state, action) => {
        state.preferences = action.payload
      })
      
      // Reset category
      .addCase(resetPreferenceCategory.fulfilled, (state, action) => {
        state.preferences = action.payload
      })
      
      // Import preferences
      .addCase(importPreferences.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(importPreferences.fulfilled, (state, action) => {
        state.loading = false
        state.preferences = action.payload
      })
      .addCase(importPreferences.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message || 'Failed to import preferences'
      })
  },
})

export const { setPreferences, updateLocalPreferences, clearError } = preferencesSlice.actions

// Selectors
export const selectPreferences = (state: { preferences: PreferencesState }) => state.preferences.preferences
export const selectPreferencesLoading = (state: { preferences: PreferencesState }) => state.preferences.loading
export const selectPreferencesError = (state: { preferences: PreferencesState }) => state.preferences.error
export const selectPreferencesInitialized = (state: { preferences: PreferencesState }) => state.preferences.initialized

export const selectThemeSettings = (state: { preferences: PreferencesState }) => state.preferences.preferences.theme
export const selectAISettings = (state: { preferences: PreferencesState }) => state.preferences.preferences.aiAgentSettings
export const selectUICustomizations = (state: { preferences: PreferencesState }) => state.preferences.preferences.customizations
export const selectPrivacySettings = (state: { preferences: PreferencesState }) => state.preferences.preferences.privacy
export const selectPerformanceSettings = (state: { preferences: PreferencesState }) => state.preferences.preferences.performance

export default preferencesSlice.reducer