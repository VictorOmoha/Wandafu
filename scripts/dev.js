#!/usr/bin/env node

const { spawn } = require('child_process')
const path = require('path')

console.log('🚀 Starting AI Browser in development mode...')

// Start Vite dev server
console.log('📦 Starting Vite dev server...')
const vite = spawn('npm', ['run', 'dev:react'], {
  stdio: 'inherit',
  shell: true,
  cwd: process.cwd()
})

// Wait a bit for Vite to start, then start Electron
setTimeout(() => {
  console.log('⚡ Starting Electron...')
  const electron = spawn('npm', ['run', 'dev:electron'], {
    stdio: 'inherit',
    shell: true,
    cwd: process.cwd()
  })

  // Handle process cleanup
  process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down...')
    vite.kill()
    electron.kill()
    process.exit(0)
  })

  electron.on('close', () => {
    console.log('🔚 Electron closed')
    vite.kill()
    process.exit(0)
  })

}, 3000)

vite.on('close', () => {
  console.log('🔚 Vite closed')
  process.exit(0)
})