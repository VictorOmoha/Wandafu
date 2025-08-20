module.exports = {
  packagerConfig: {
    name: 'AI Browser',
    executableName: 'ai-browser',
    icon: './assets/icon',
    ignore: [
      /^\/src/,
      /^\/\.vscode/,
      /^\/\.kiro/,
      /node_modules\/(?!.*\.(js|json|node)$)/
    ]
  },
  rebuildConfig: {},
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      config: {},
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['darwin'],
    },
    {
      name: '@electron-forge/maker-deb',
      config: {},
    },
    {
      name: '@electron-forge/maker-rpm',
      config: {},
    },
  ],
}