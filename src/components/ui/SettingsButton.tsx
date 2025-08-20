import React, { useState } from 'react'
import styled from 'styled-components'
import { Settings } from 'lucide-react'
import SettingsModal from '../settings/SettingsModal'

const Button = styled.button`
  display: flex
  align-items: center
  justify-content: center
  width: 40px
  height: 40px
  border: none
  background: transparent
  color: ${props => props.theme.colors.text}
  border-radius: 8px
  cursor: pointer
  transition: all 0.2s ease

  &:hover {
    background: ${props => props.theme.colors.primary + '20'}
    color: ${props => props.theme.colors.primary}
  }

  &:active {
    transform: scale(0.95)
  }
`

const SettingsButton: React.FC = () => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  return (
    <>
      <Button
        onClick={() => setIsSettingsOpen(true)}
        title="Settings"
        aria-label="Open settings"
      >
        <Settings size={20} />
      </Button>
      
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </>
  )
}

export default SettingsButton