import React, { useState, useEffect } from 'react'
import styled from 'styled-components'
import { useSelector, useDispatch } from 'react-redux'
import { RootState } from '../../store'
import { Workspace, TabGroup } from '../../types'
import { workspaceService } from '../../services/WorkspaceService'
import { setTabs, addTab, removeTab } from '../../store/slices/browserSlice'

interface WorkspaceManagerProps {
  isOpen: boolean
  onClose: () => void
}

const Overlay = styled.div<{ $isOpen: boolean }>`
  position: fixed
  top: 0
  left: 0
  right: 0
  bottom: 0
  background: rgba(0, 0, 0, 0.5)
  display: ${props => props.$isOpen ? 'flex' : 'none'}
  align-items: center
  justify-content: center
  z-index: 1000
`

const Modal = styled.div`
  background: ${props => props.theme.colors.surface}
  border-radius: 16px
  padding: 24px
  width: 90%
  max-width: 800px
  max-height: 80vh
  overflow-y: auto
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3)
`

const Header = styled.div`
  display: flex
  justify-content: space-between
  align-items: center
  margin-bottom: 24px
`

const Title = styled.h2`
  color: ${props => props.theme.colors.text}
  margin: 0
  font-size: 24px
  font-weight: 600
`

const CloseButton = styled.button`
  background: none
  border: none
  color: ${props => props.theme.colors.textSecondary}
  font-size: 24px
  cursor: pointer
  padding: 8px
  border-radius: 8px
  transition: all 0.2s ease

  &:hover {
    background: ${props => props.theme.colors.border}
    color: ${props => props.theme.colors.text}
  }
`

const WorkspaceGrid = styled.div`
  display: grid
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr))
  gap: 16px
  margin-bottom: 24px
`

const WorkspaceCard = styled.div<{ $isActive: boolean; $color: string }>`
  background: ${props => props.theme.colors.background}
  border: 2px solid ${props => props.$isActive ? props.$color : props.theme.colors.border}
  border-radius: 12px
  padding: 16px
  cursor: pointer
  transition: all 0.2s ease
  position: relative

  &:hover {
    border-color: ${props => props.$color}
    transform: translateY(-2px)
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1)
  }
`

const WorkspaceHeader = styled.div`
  display: flex
  align-items: center
  margin-bottom: 12px
`

const WorkspaceIcon = styled.div<{ $color: string }>`
  width: 40px
  height: 40px
  border-radius: 8px
  background: ${props => props.$color}20
  display: flex
  align-items: center
  justify-content: center
  font-size: 20px
  margin-right: 12px
`

const WorkspaceInfo = styled.div`
  flex: 1
`

const WorkspaceName = styled.h3`
  color: ${props => props.theme.colors.text}
  margin: 0 0 4px 0
  font-size: 16px
  font-weight: 600
`

const WorkspaceDescription = styled.p`
  color: ${props => props.theme.colors.textSecondary}
  margin: 0
  font-size: 14px
`

const WorkspaceStats = styled.div`
  display: flex
  justify-content: space-between
  align-items: center
  margin-top: 12px
  padding-top: 12px
  border-top: 1px solid ${props => props.theme.colors.border}
`

const StatItem = styled.div`
  text-align: center
`

const StatValue = styled.div`
  color: ${props => props.theme.colors.text}
  font-size: 18px
  font-weight: 600
`

const StatLabel = styled.div`
  color: ${props => props.theme.colors.textSecondary}
  font-size: 12px
`

const ActiveBadge = styled.div<{ $color: string }>`
  position: absolute
  top: 12px
  right: 12px
  background: ${props => props.$color}
  color: white
  padding: 4px 8px
  border-radius: 12px
  font-size: 10px
  font-weight: 600
  text-transform: uppercase
`

const CreateButton = styled.button`
  background: ${props => props.theme.colors.primary}
  color: white
  border: none
  border-radius: 8px
  padding: 12px 24px
  font-size: 14px
  font-weight: 600
  cursor: pointer
  transition: all 0.2s ease

  &:hover {
    background: ${props => props.theme.colors.primaryDark}
    transform: translateY(-1px)
  }
`

const CreateForm = styled.div`
  background: ${props => props.theme.colors.background}
  border-radius: 12px
  padding: 20px
  margin-bottom: 24px
`

const FormRow = styled.div`
  display: flex
  gap: 12px
  margin-bottom: 16px
`

const Input = styled.input`
  flex: 1
  background: ${props => props.theme.colors.surface}
  border: 1px solid ${props => props.theme.colors.border}
  border-radius: 8px
  padding: 12px
  color: ${props => props.theme.colors.text}
  font-size: 14px

  &:focus {
    outline: none
    border-color: ${props => props.theme.colors.primary}
  }

  &::placeholder {
    color: ${props => props.theme.colors.textSecondary}
  }
`

const TextArea = styled.textarea`
  width: 100%
  background: ${props => props.theme.colors.surface}
  border: 1px solid ${props => props.theme.colors.border}
  border-radius: 8px
  padding: 12px
  color: ${props => props.theme.colors.text}
  font-size: 14px
  resize: vertical
  min-height: 80px

  &:focus {
    outline: none
    border-color: ${props => props.theme.colors.primary}
  }

  &::placeholder {
    color: ${props => props.theme.colors.textSecondary}
  }
`

const ButtonRow = styled.div`
  display: flex
  gap: 12px
  justify-content: flex-end
`

const SecondaryButton = styled.button`
  background: transparent
  color: ${props => props.theme.colors.textSecondary}
  border: 1px solid ${props => props.theme.colors.border}
  border-radius: 8px
  padding: 8px 16px
  font-size: 14px
  cursor: pointer
  transition: all 0.2s ease

  &:hover {
    background: ${props => props.theme.colors.border}
    color: ${props => props.theme.colors.text}
  }
`

export const WorkspaceManager: React.FC<WorkspaceManagerProps> = ({ isOpen, onClose }) => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newWorkspaceName, setNewWorkspaceName] = useState('')
  const [newWorkspaceDescription, setNewWorkspaceDescription] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const tabs = useSelector((state: RootState) => state.browser.tabs)
  const dispatch = useDispatch()

  useEffect(() => {
    if (isOpen) {
      loadWorkspaces()
    }
  }, [isOpen])

  const loadWorkspaces = () => {
    const allWorkspaces = workspaceService.getWorkspaces()
    setWorkspaces(allWorkspaces)
  }

  const handleCreateWorkspace = async () => {
    if (!newWorkspaceName.trim()) return

    setIsLoading(true)
    try {
      await workspaceService.createWorkspace(newWorkspaceName.trim(), newWorkspaceDescription.trim())
      setNewWorkspaceName('')
      setNewWorkspaceDescription('')
      setShowCreateForm(false)
      loadWorkspaces()
    } catch (error) {
      console.error('Failed to create workspace:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSwitchWorkspace = async (workspaceId: string) => {
    setIsLoading(true)
    try {
      await workspaceService.switchWorkspace(workspaceId)
      loadWorkspaces()
      
      // Filter tabs for the new workspace
      const workspace = workspaces.find(w => w.id === workspaceId)
      if (workspace) {
        const workspaceTabs = tabs.filter(tab => workspace.tabIds.includes(tab.id))
        dispatch(setTabs(workspaceTabs))
      }
    } catch (error) {
      console.error('Failed to switch workspace:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const getTabCount = (workspace: Workspace): number => {
    return workspace.tabIds.length
  }

  const getGroupCount = (workspace: Workspace): number => {
    return workspaceService.getTabGroups(workspace.id).length
  }

  const formatLastAccessed = (date: Date): string => {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    
    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    return date.toLocaleDateString()
  }

  if (!isOpen) return null

  return (
    <Overlay $isOpen={isOpen} onClick={onClose}>
      <Modal onClick={(e) => e.stopPropagation()}>
        <Header>
          <Title>Workspace Manager</Title>
          <CloseButton onClick={onClose}>×</CloseButton>
        </Header>

        {showCreateForm && (
          <CreateForm>
            <FormRow>
              <Input
                type="text"
                placeholder="Workspace name"
                value={newWorkspaceName}
                onChange={(e) => setNewWorkspaceName(e.target.value)}
              />
            </FormRow>
            <TextArea
              placeholder="Description (optional)"
              value={newWorkspaceDescription}
              onChange={(e) => setNewWorkspaceDescription(e.target.value)}
            />
            <ButtonRow>
              <SecondaryButton onClick={() => setShowCreateForm(false)}>
                Cancel
              </SecondaryButton>
              <CreateButton 
                onClick={handleCreateWorkspace}
                disabled={isLoading || !newWorkspaceName.trim()}
              >
                {isLoading ? 'Creating...' : 'Create Workspace'}
              </CreateButton>
            </ButtonRow>
          </CreateForm>
        )}

        <WorkspaceGrid>
          {workspaces.map((workspace) => (
            <WorkspaceCard
              key={workspace.id}
              $isActive={workspace.isActive}
              $color={workspace.color}
              onClick={() => handleSwitchWorkspace(workspace.id)}
            >
              {workspace.isActive && (
                <ActiveBadge $color={workspace.color}>Active</ActiveBadge>
              )}
              
              <WorkspaceHeader>
                <WorkspaceIcon $color={workspace.color}>
                  {workspace.icon}
                </WorkspaceIcon>
                <WorkspaceInfo>
                  <WorkspaceName>{workspace.name}</WorkspaceName>
                  {workspace.description && (
                    <WorkspaceDescription>{workspace.description}</WorkspaceDescription>
                  )}
                </WorkspaceInfo>
              </WorkspaceHeader>

              <WorkspaceStats>
                <StatItem>
                  <StatValue>{getTabCount(workspace)}</StatValue>
                  <StatLabel>Tabs</StatLabel>
                </StatItem>
                <StatItem>
                  <StatValue>{getGroupCount(workspace)}</StatValue>
                  <StatLabel>Groups</StatLabel>
                </StatItem>
                <StatItem>
                  <StatValue>{formatLastAccessed(workspace.lastAccessed)}</StatValue>
                  <StatLabel>Last Used</StatLabel>
                </StatItem>
              </WorkspaceStats>
            </WorkspaceCard>
          ))}
        </WorkspaceGrid>

        <CreateButton onClick={() => setShowCreateForm(true)}>
          + Create New Workspace
        </CreateButton>
      </Modal>
    </Overlay>
  )
}