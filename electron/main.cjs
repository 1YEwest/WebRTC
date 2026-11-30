const { app, BrowserWindow, Menu, session, shell } = require('electron')
const path = require('node:path')

const APP_NAME = 'WebRTC Call'
const APP_ID = 'com.e16ir.webrtc-call'

app.setName(APP_NAME)
if (process.platform === 'win32') {
  app.setAppUserModelId(APP_ID)
}

// Allow the remote video to start playing without an extra click.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')

const isTrustedUrl = (url) =>
  url.startsWith('file://') ||
  url.startsWith('http://localhost:') ||
  url.startsWith('http://127.0.0.1:')

function createWindow() {
  const win = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 760,
    minHeight: 520,
    title: APP_NAME,
    backgroundColor: '#0b1220',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  })

  win.once('ready-to-show', () => win.show())
  win.setMenuBarVisibility(false)

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  win.webContents.on('will-navigate', (event, url) => {
    if (!isTrustedUrl(url)) event.preventDefault()
  })

  const devServerUrl = process.env.ELECTRON_START_URL
  if (devServerUrl) {
    win.loadURL(devServerUrl)
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }

  return win
}

// The app only renders its own local page, so camera and microphone may be
// granted without an extra Chromium permission prompt.
function configureMediaPermissions() {
  const allowed = new Set(['media', 'mediaKeySystem', 'display-capture'])

  session.defaultSession.setPermissionRequestHandler(
    (_webContents, permission, callback) => {
      callback(allowed.has(permission))
    },
  )

  session.defaultSession.setPermissionCheckHandler(
    (_webContents, permission) => allowed.has(permission),
  )
}

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows()
    if (win) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
  })

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null)
    configureMediaPermissions()
    createWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
