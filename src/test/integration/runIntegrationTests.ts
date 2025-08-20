#!/usr/bin/env node

/**
 * Integration Test Runner
 * 
 * This script runs all integration tests in the correct order and provides
 * comprehensive reporting on the system integration status.
 */

import { execSync } from 'child_process'
import { existsSync } from 'fs'
import path from 'path'

interface TestResult {
  name: string
  passed: boolean
  duration: number
  errors: string[]
}

interface TestSuite {
  name: string
  tests: TestResult[]
  totalDuration: number
  passRate: number
}

class IntegrationTestRunner {
  private testSuites: string[] = [
    'SystemIntegration.test.ts',
    'AIBrowserIntegration.test.ts', 
    'EndToEndWorkflows.test.ts',
    'CompleteSystemIntegration.test.ts'
  ]

  private results: TestSuite[] = []

  async runAllTests(): Promise<void> {
    console.log('🚀 Starting Integration Test Suite')
    console.log('=' .repeat(50))

    for (const testFile of this.testSuites) {
      await this.runTestSuite(testFile)
    }

    this.generateReport()
  }

  private async runTestSuite(testFile: string): Promise<void> {
    const testPath = path.join(__dirname, testFile)
    
    if (!existsSync(testPath)) {
      console.log(`⚠️  Test file not found: ${testFile}`)
      return
    }

    console.log(`\n📋 Running ${testFile}...`)
    
    const startTime = Date.now()
    let passed = false
    let errors: string[] = []

    try {
      // Run the test using vitest
      const result = execSync(
        `npx vitest run ${testPath} --reporter=json`,
        { 
          encoding: 'utf8',
          cwd: process.cwd(),
          timeout: 60000 // 1 minute timeout
        }
      )

      const testResults = JSON.parse(result)
      passed = testResults.success
      
      if (!passed && testResults.errors) {
        errors = testResults.errors.map((err: any) => err.message || err.toString())
      }

    } catch (error: any) {
      passed = false
      errors.push(error.message || error.toString())
    }

    const duration = Date.now() - startTime

    const testSuite: TestSuite = {
      name: testFile,
      tests: [{
        name: testFile,
        passed,
        duration,
        errors
      }],
      totalDuration: duration,
      passRate: passed ? 100 : 0
    }

    this.results.push(testSuite)

    if (passed) {
      console.log(`✅ ${testFile} - PASSED (${duration}ms)`)
    } else {
      console.log(`❌ ${testFile} - FAILED (${duration}ms)`)
      errors.forEach(error => console.log(`   Error: ${error}`))
    }
  }

  private generateReport(): void {
    console.log('\n' + '='.repeat(50))
    console.log('📊 INTEGRATION TEST REPORT')
    console.log('='.repeat(50))

    const totalTests = this.results.length
    const passedTests = this.results.filter(suite => suite.passRate === 100).length
    const totalDuration = this.results.reduce((sum, suite) => sum + suite.totalDuration, 0)
    const overallPassRate = (passedTests / totalTests) * 100

    console.log(`\n📈 Summary:`)
    console.log(`   Total Test Suites: ${totalTests}`)
    console.log(`   Passed: ${passedTests}`)
    console.log(`   Failed: ${totalTests - passedTests}`)
    console.log(`   Pass Rate: ${overallPassRate.toFixed(1)}%`)
    console.log(`   Total Duration: ${totalDuration}ms`)

    console.log(`\n📋 Detailed Results:`)
    this.results.forEach(suite => {
      const status = suite.passRate === 100 ? '✅' : '❌'
      console.log(`   ${status} ${suite.name} - ${suite.passRate.toFixed(1)}% (${suite.totalDuration}ms)`)
      
      if (suite.passRate < 100) {
        suite.tests.forEach(test => {
          test.errors.forEach(error => {
            console.log(`      ⚠️  ${error}`)
          })
        })
      }
    })

    // Integration Health Check
    console.log(`\n🏥 Integration Health Check:`)
    this.performHealthCheck()

    // Recommendations
    console.log(`\n💡 Recommendations:`)
    this.generateRecommendations()

    console.log('\n' + '='.repeat(50))
    
    if (overallPassRate === 100) {
      console.log('🎉 All integration tests passed! System is ready for production.')
    } else {
      console.log('⚠️  Some integration tests failed. Please review and fix issues before deployment.')
      process.exit(1)
    }
  }

  private performHealthCheck(): void {
    const healthChecks = [
      {
        name: 'Component Integration',
        status: this.results.find(r => r.name.includes('SystemIntegration'))?.passRate === 100
      },
      {
        name: 'AI Service Integration', 
        status: this.results.find(r => r.name.includes('AIBrowserIntegration'))?.passRate === 100
      },
      {
        name: 'End-to-End Workflows',
        status: this.results.find(r => r.name.includes('EndToEndWorkflows'))?.passRate === 100
      },
      {
        name: 'Complete System Integration',
        status: this.results.find(r => r.name.includes('CompleteSystemIntegration'))?.passRate === 100
      }
    ]

    healthChecks.forEach(check => {
      const status = check.status ? '🟢' : '🔴'
      console.log(`   ${status} ${check.name}`)
    })
  }

  private generateRecommendations(): void {
    const failedSuites = this.results.filter(suite => suite.passRate < 100)
    
    if (failedSuites.length === 0) {
      console.log('   ✨ All systems operational! Consider adding more edge case tests.')
      return
    }

    failedSuites.forEach(suite => {
      console.log(`   🔧 Fix issues in ${suite.name}:`)
      
      if (suite.name.includes('SystemIntegration')) {
        console.log('      - Check service initialization order')
        console.log('      - Verify event handling between components')
        console.log('      - Review error handling mechanisms')
      }
      
      if (suite.name.includes('AIBrowserIntegration')) {
        console.log('      - Verify AI service connections')
        console.log('      - Check browser automation capabilities')
        console.log('      - Review content generation workflows')
      }
      
      if (suite.name.includes('EndToEndWorkflows')) {
        console.log('      - Test complete user journeys')
        console.log('      - Verify state management across workflows')
        console.log('      - Check UI responsiveness')
      }
      
      if (suite.name.includes('CompleteSystemIntegration')) {
        console.log('      - Review full application rendering')
        console.log('      - Check cross-component communication')
        console.log('      - Verify error boundaries and recovery')
      }
    })
  }
}

// Run the integration tests if this script is executed directly
if (require.main === module) {
  const runner = new IntegrationTestRunner()
  runner.runAllTests().catch(error => {
    console.error('❌ Integration test runner failed:', error)
    process.exit(1)
  })
}

export { IntegrationTestRunner }