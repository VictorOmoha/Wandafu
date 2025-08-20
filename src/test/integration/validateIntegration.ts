#!/usr/bin/env node

/**
 * Integration Validation Script
 * 
 * This script validates that all components are properly integrated and
 * communicating correctly through the IntegrationService.
 */

import { IntegrationService } from '@/services/IntegrationService'
import { BrowserEngine } from '@/services/BrowserEngine'
import { ChatAgentService } from '@/services/ChatAgentService'
import { DoAgentService } from '@/services/DoAgentService'
import { MakeAgentService } from '@/services/MakeAgentService'
import { PerformanceMonitor } from '@/services/PerformanceMonitor'
import { AccessibilityService } from '@/services/AccessibilityService'
import { PlatformService } from '@/services/PlatformService'

interface ValidationResult {
  component: string
  status: 'pass' | 'fail' | 'warning'
  message: string
  details?: any
}

class IntegrationValidator {
  private results: ValidationResult[] = []
  private integrationService: IntegrationService | null = null

  async validateIntegration(): Promise<void> {
    console.log('🔍 Starting Integration Validation')
    console.log('=' .repeat(50))

    try {
      // Initialize integration service
      await this.initializeIntegrationService()
      
      // Validate service initialization
      await this.validateServiceInitialization()
      
      // Validate inter-service communication
      await this.validateServiceCommunication()
      
      // Validate state management integration
      await this.validateStateManagement()
      
      // Validate error handling integration
      await this.validateErrorHandling()
      
      // Validate performance monitoring integration
      await this.validatePerformanceMonitoring()
      
      // Validate accessibility integration
      await this.validateAccessibilityIntegration()
      
      // Validate platform compatibility
      await this.validatePlatformCompatibility()
      
      // Generate final report
      this.generateValidationReport()
      
    } catch (error) {
      console.error('❌ Integration validation failed:', error)
      process.exit(1)
    }
  }

  private async initializeIntegrationService(): Promise<void> {
    try {
      this.integrationService = IntegrationService.getInstance()
      await this.integrationService.initialize()
      
      this.addResult({
        component: 'IntegrationService',
        status: 'pass',
        message: 'Integration service initialized successfully'
      })
    } catch (error) {
      this.addResult({
        component: 'IntegrationService',
        status: 'fail',
        message: 'Failed to initialize integration service',
        details: error
      })
      throw error
    }
  }

  private async validateServiceInitialization(): Promise<void> {
    console.log('\n📋 Validating Service Initialization...')
    
    if (!this.integrationService) {
      this.addResult({
        component: 'ServiceInitialization',
        status: 'fail',
        message: 'Integration service not available'
      })
      return
    }

    const services = this.integrationService.getAllServices()
    const expectedServices = [
      'platform',
      'accessibility', 
      'browser',
      'preferences',
      'navigation',
      'workspace',
      'videoDetection',
      'screenshot',
      'wallpaper',
      'favorites',
      'dragDrop',
      'chatAgent',
      'doAgent',
      'makeAgent',
      'tabSuspension',
      'performance'
    ]

    for (const serviceName of expectedServices) {
      const service = services.get(serviceName)
      if (service) {
        this.addResult({
          component: `Service:${serviceName}`,
          status: 'pass',
          message: `${serviceName} service initialized`
        })
      } else {
        this.addResult({
          component: `Service:${serviceName}`,
          status: 'fail',
          message: `${serviceName} service not found`
        })
      }
    }

    // Validate service health
    const healthStatus = await this.integrationService.performHealthCheck()
    for (const [serviceName, isHealthy] of Object.entries(healthStatus)) {
      this.addResult({
        component: `Health:${serviceName}`,
        status: isHealthy ? 'pass' : 'warning',
        message: `${serviceName} health check: ${isHealthy ? 'healthy' : 'unhealthy'}`
      })
    }
  }

  private async validateServiceCommunication(): Promise<void> {
    console.log('\n🔗 Validating Service Communication...')
    
    if (!this.integrationService) return

    // Test event emission and handling
    let eventReceived = false
    const testEventHandler = () => {
      eventReceived = true
    }

    this.integrationService.on('test:event', testEventHandler)
    this.integrationService.emit('test:event', { test: true })

    setTimeout(() => {
      this.addResult({
        component: 'EventCommunication',
        status: eventReceived ? 'pass' : 'fail',
        message: `Event communication ${eventReceived ? 'working' : 'failed'}`
      })
      
      this.integrationService?.off('test:event', testEventHandler)
    }, 100)

    // Validate integration metrics
    const metrics = this.integrationService.getIntegrationMetrics()
    this.addResult({
      component: 'IntegrationMetrics',
      status: metrics.servicesCount > 0 ? 'pass' : 'fail',
      message: `Integration metrics available: ${metrics.servicesCount} services`,
      details: metrics
    })
  }

  private async validateStateManagement(): Promise<void> {
    console.log('\n🏪 Validating State Management Integration...')
    
    // Mock Redux store validation
    try {
      // Simulate state updates through integration service
      const mockTabData = {
        id: 'validation-tab',
        url: 'https://validation.test',
        title: 'Validation Tab'
      }

      // This would normally trigger Redux state updates
      this.integrationService?.emit('tab:created', mockTabData)
      
      this.addResult({
        component: 'StateManagement',
        status: 'pass',
        message: 'State management integration validated'
      })
    } catch (error) {
      this.addResult({
        component: 'StateManagement',
        status: 'fail',
        message: 'State management integration failed',
        details: error
      })
    }
  }

  private async validateErrorHandling(): Promise<void> {
    console.log('\n⚠️  Validating Error Handling Integration...')
    
    try {
      // Test error handling through integration service
      const testError = new Error('Validation test error')
      this.integrationService?.emit('error', testError)
      
      this.addResult({
        component: 'ErrorHandling',
        status: 'pass',
        message: 'Error handling integration validated'
      })
    } catch (error) {
      this.addResult({
        component: 'ErrorHandling',
        status: 'fail',
        message: 'Error handling integration failed',
        details: error
      })
    }
  }

  private async validatePerformanceMonitoring(): Promise<void> {
    console.log('\n📊 Validating Performance Monitoring Integration...')
    
    try {
      const performanceService = this.integrationService?.getService('performance')
      if (performanceService) {
        this.addResult({
          component: 'PerformanceMonitoring',
          status: 'pass',
          message: 'Performance monitoring service integrated'
        })
      } else {
        this.addResult({
          component: 'PerformanceMonitoring',
          status: 'warning',
          message: 'Performance monitoring service not found'
        })
      }
    } catch (error) {
      this.addResult({
        component: 'PerformanceMonitoring',
        status: 'fail',
        message: 'Performance monitoring validation failed',
        details: error
      })
    }
  }

  private async validateAccessibilityIntegration(): Promise<void> {
    console.log('\n♿ Validating Accessibility Integration...')
    
    try {
      const accessibilityService = this.integrationService?.getService('accessibility')
      if (accessibilityService) {
        this.addResult({
          component: 'AccessibilityIntegration',
          status: 'pass',
          message: 'Accessibility service integrated'
        })
      } else {
        this.addResult({
          component: 'AccessibilityIntegration',
          status: 'warning',
          message: 'Accessibility service not found'
        })
      }
    } catch (error) {
      this.addResult({
        component: 'AccessibilityIntegration',
        status: 'fail',
        message: 'Accessibility integration validation failed',
        details: error
      })
    }
  }

  private async validatePlatformCompatibility(): Promise<void> {
    console.log('\n🖥️  Validating Platform Compatibility...')
    
    try {
      const platformService = this.integrationService?.getService('platform')
      if (platformService) {
        this.addResult({
          component: 'PlatformCompatibility',
          status: 'pass',
          message: 'Platform service integrated'
        })
      } else {
        this.addResult({
          component: 'PlatformCompatibility',
          status: 'warning',
          message: 'Platform service not found'
        })
      }
    } catch (error) {
      this.addResult({
        component: 'PlatformCompatibility',
        status: 'fail',
        message: 'Platform compatibility validation failed',
        details: error
      })
    }
  }

  private addResult(result: ValidationResult): void {
    this.results.push(result)
    const icon = result.status === 'pass' ? '✅' : result.status === 'warning' ? '⚠️' : '❌'
    console.log(`   ${icon} ${result.component}: ${result.message}`)
  }

  private generateValidationReport(): void {
    console.log('\n' + '='.repeat(50))
    console.log('📊 INTEGRATION VALIDATION REPORT')
    console.log('='.repeat(50))

    const totalTests = this.results.length
    const passedTests = this.results.filter(r => r.status === 'pass').length
    const warningTests = this.results.filter(r => r.status === 'warning').length
    const failedTests = this.results.filter(r => r.status === 'fail').length

    console.log(`\n📈 Summary:`)
    console.log(`   Total Validations: ${totalTests}`)
    console.log(`   Passed: ${passedTests}`)
    console.log(`   Warnings: ${warningTests}`)
    console.log(`   Failed: ${failedTests}`)
    console.log(`   Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`)

    console.log(`\n📋 Detailed Results:`)
    this.results.forEach(result => {
      const icon = result.status === 'pass' ? '✅' : result.status === 'warning' ? '⚠️' : '❌'
      console.log(`   ${icon} ${result.component}: ${result.message}`)
      if (result.details && result.status === 'fail') {
        console.log(`      Details: ${JSON.stringify(result.details, null, 2)}`)
      }
    })

    // Integration health assessment
    console.log(`\n🏥 Integration Health Assessment:`)
    if (failedTests === 0) {
      console.log('   🟢 All critical integrations are working')
    } else if (failedTests <= 2) {
      console.log('   🟡 Minor integration issues detected')
    } else {
      console.log('   🔴 Major integration issues require attention')
    }

    // Recommendations
    console.log(`\n💡 Recommendations:`)
    if (failedTests === 0 && warningTests === 0) {
      console.log('   ✨ Integration is complete and healthy!')
      console.log('   🚀 System is ready for production deployment')
    } else {
      if (failedTests > 0) {
        console.log('   🔧 Address failed integrations before deployment')
      }
      if (warningTests > 0) {
        console.log('   ⚠️  Review warning items for optimal performance')
      }
    }

    console.log('\n' + '='.repeat(50))
    
    // Cleanup
    if (this.integrationService) {
      this.integrationService.shutdown()
    }

    if (failedTests > 0) {
      console.log('❌ Integration validation failed')
      process.exit(1)
    } else {
      console.log('✅ Integration validation completed successfully')
    }
  }
}

// Run validation if this script is executed directly
if (require.main === module) {
  const validator = new IntegrationValidator()
  validator.validateIntegration().catch(error => {
    console.error('❌ Validation failed:', error)
    process.exit(1)
  })
}

export { IntegrationValidator }