import React from 'react'
import styled from 'styled-components'

const GroupContainer = styled.div`
  margin-bottom: 32px
`

const GroupHeader = styled.div`
  margin-bottom: 16px
  padding-bottom: 8px
  border-bottom: 1px solid ${props => props.theme.colors.border}
`

const GroupTitle = styled.h4`
  margin: 0 0 4px 0
  font-size: 16px
  font-weight: 600
  color: ${props => props.theme.colors.text}
`

const GroupDescription = styled.p`
  margin: 0
  font-size: 14px
  color: ${props => props.theme.colors.textSecondary}
  opacity: 0.8
`

const GroupContent = styled.div`
  display: flex
  flex-direction: column
  gap: 16px
`

interface SettingsGroupProps {
  title: string
  description?: string
  children: React.ReactNode
}

const SettingsGroup: React.FC<SettingsGroupProps> = ({ title, description, children }) => {
  return (
    <GroupContainer>
      <GroupHeader>
        <GroupTitle>{title}</GroupTitle>
        {description && <GroupDescription>{description}</GroupDescription>}
      </GroupHeader>
      <GroupContent>
        {children}
      </GroupContent>
    </GroupContainer>
  )
}

export default SettingsGroup