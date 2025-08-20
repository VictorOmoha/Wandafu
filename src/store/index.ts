import { configureStore } from '@reduxjs/toolkit'
import { tabsSlice } from './slices/tabsSlice'
import { aiSlice } from './slices/aiSlice'
import { uiSlice } from './slices/uiSlice'
import browserReducer from './slices/browserSlice'
import preferencesReducer from './slices/preferencesSlice'
import workspaceReducer from './slices/workspaceSlice'

export const store = configureStore({
  reducer: {
    tabs: tabsSlice.reducer,
    ai: aiSlice.reducer,
    ui: uiSlice.reducer,
    browser: browserReducer,
    preferences: preferencesReducer,
    workspace: workspaceReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch