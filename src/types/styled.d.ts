import 'styled-components'

declare module 'styled-components' {
  export interface DefaultTheme {
    colors: {
      background: string
      sidebar: string
      tabBar: string
      border: string
      text: string
      textSecondary: string
      accent: string
      accentHover: string
      error: string
      success: string
      warning: string
    }
    fonts: {
      primary: string
      mono: string
    }
    sizes: {
      sidebar: string
      tabBar: string
      borderRadius: string
      borderRadiusSmall: string
    }
    animations: {
      fast: string
      medium: string
      slow: string
    }
  }
}