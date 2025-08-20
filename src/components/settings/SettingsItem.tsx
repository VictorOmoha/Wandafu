import React from 'react'
import styled from 'styled-components'

const ItemContainer = styled.div`
  display: flex
  align-items: flex-start
  justify-content: space-between
  gap: 16px
  padding: 12px 0
`

const ItemInfo = styled.div`
  flex: 1
`

const ItemLabel = styled.label`
  display: block
  font-size: 14px
  font-weight: 500
  color: ${props => props.theme.colors.text}
  margin-bottom: 4px
  cursor: pointer
`

const ItemDescription = styled.p`
  margin: 0
  font-size: 12px
  color: ${props => props.theme.colors.textSecondary}
  opacity: 0.8
  line-height: 1.4
`

const ItemControl = styled.div`
  display: flex
  align-items: center
  min-width: 200px
  justify-content: flex-end
`

const Toggle = styled.button<{ active: boolean }>`
  width: 48px
  height: 24px
  border-radius: 12px
  border: none
  background: ${props => props.active ? props.theme.colors.primary : props.theme.colors.border}
  cursor: pointer
  position: relative
  transition: all 0.2s ease

  &::after {
    content: ''
    position: absolute
    top: 2px
    left: ${props => props.active ? '26px' : '2px'}
    width: 20px
    height: 20px
    border-radius: 50%
    background: white
    transition: all 0.2s ease
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2)
  }

  &:hover {
    opacity: 0.8
  }
`

const Select = styled.select`
  padding: 8px 12px
  border: 1px solid ${props => props.theme.colors.border}
  border-radius: 6px
  background: ${props => props.theme.colors.surface}
  color: ${props => props.theme.colors.text}
  font-size: 14px
  cursor: pointer
  min-width: 120px

  &:focus {
    outline: none
    border-color: ${props => props.theme.colors.primary}
    box-shadow: 0 0 0 2px ${props => props.theme.colors.primary}20
  }
`

const RangeContainer = styled.div`
  display: flex
  align-items: center
  gap: 12px
  min-width: 200px
`

const RangeInput = styled.input`
  flex: 1
  height: 4px
  border-radius: 2px
  background: ${props => props.theme.colors.border}
  outline: none
  cursor: pointer

  &::-webkit-slider-thumb {
    appearance: none
    width: 16px
    height: 16px
    border-radius: 50%
    background: ${props => props.theme.colors.primary}
    cursor: pointer
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2)
  }

  &::-moz-range-thumb {
    width: 16px
    height: 16px
    border-radius: 50%
    background: ${props => props.theme.colors.primary}
    cursor: pointer
    border: none
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2)
  }
`

const RangeValue = styled.span`
  font-size: 12px
  color: ${props => props.theme.colors.textSecondary}
  min-width: 40px
  text-align: right
`

const ColorInput = styled.input`
  width: 40px
  height: 32px
  border: 1px solid ${props => props.theme.colors.border}
  border-radius: 6px
  background: transparent
  cursor: pointer
  padding: 0

  &::-webkit-color-swatch-wrapper {
    padding: 0
  }

  &::-webkit-color-swatch {
    border: none
    border-radius: 4px
  }
`

const TextInput = styled.input`
  padding: 8px 12px
  border: 1px solid ${props => props.theme.colors.border}
  border-radius: 6px
  background: ${props => props.theme.colors.surface}
  color: ${props => props.theme.colors.text}
  font-size: 14px
  min-width: 200px

  &:focus {
    outline: none
    border-color: ${props => props.theme.colors.primary}
    box-shadow: 0 0 0 2px ${props => props.theme.colors.primary}20
  }
`

const CustomContent = styled.div`
  display: flex
  align-items: center
  justify-content: flex-end
  min-width: 200px
`

interface SettingsItemProps {
  type: 'boolean' | 'select' | 'range' | 'color' | 'text' | 'file' | 'custom'
  label: string
  description?: string
  value?: any
  options?: { label: string; value: any }[]
  min?: number
  max?: number
  step?: number
  accept?: string
  onChange?: (value: any) => void
  children?: React.ReactNode
}

const SettingsItem: React.FC<SettingsItemProps> = ({
  type,
  label,
  description,
  value,
  options = [],
  min = 0,
  max = 100,
  step = 1,
  accept,
  onChange,
  children
}) => {
  const handleChange = (newValue: any) => {
    onChange?.(newValue)
  }

  const renderControl = () => {
    switch (type) {
      case 'boolean':
        return (
          <Toggle
            active={value}
            onClick={() => handleChange(!value)}
          />
        )

      case 'select':
        return (
          <Select
            value={value}
            onChange={(e) => handleChange(e.target.value)}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        )

      case 'range':
        return (
          <RangeContainer>
            <RangeInput
              type="range"
              min={min}
              max={max}
              step={step}
              value={value}
              onChange={(e) => handleChange(Number(e.target.value))}
            />
            <RangeValue>{value}</RangeValue>
          </RangeContainer>
        )

      case 'color':
        return (
          <ColorInput
            type="color"
            value={value}
            onChange={(e) => handleChange(e.target.value)}
          />
        )

      case 'text':
        return (
          <TextInput
            type="text"
            value={value}
            onChange={(e) => handleChange(e.target.value)}
          />
        )

      case 'file':
        return (
          <TextInput
            type="file"
            accept={accept}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) {
                handleChange(file)
              }
            }}
          />
        )

      case 'custom':
        return <CustomContent>{children}</CustomContent>

      default:
        return null
    }
  }

  return (
    <ItemContainer>
      <ItemInfo>
        <ItemLabel>{label}</ItemLabel>
        {description && <ItemDescription>{description}</ItemDescription>}
      </ItemInfo>
      <ItemControl>
        {renderControl()}
      </ItemControl>
    </ItemContainer>
  )
}

export default SettingsItem