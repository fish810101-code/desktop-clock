const { app, BrowserWindow, Menu, screen, ipcMain } = require('electron');

app.disableHardwareAcceleration();
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu');

let mainWindow;
let currentTimezone = 'local';

const timezones = [
  { label: '本地时间', value: 'local' },
  { label: '北京时间', value: 'Asia/Shanghai' },
  { label: '东京时间', value: 'Asia/Tokyo' },
  { label: '纽约时间', value: 'America/New_York' },
  { label: '伦敦时间', value: 'Europe/London' },
];

function buildContextMenu() {
  return Menu.buildFromTemplate([
    {
      label: '时区',
      submenu: timezones.map((tz) => ({
        label: tz.label,
        type: 'radio',
        checked: tz.value === currentTimezone,
        click: () => {
          currentTimezone = tz.value;
          mainWindow.webContents.send('set-timezone', tz.value);
        },
      })),
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => app.quit(),
    },
  ]);
}

function createCircularMask(size) {
  const center = size / 2;
  const radius = size / 2;
  const mask = [];

  for (let y = 0; y < size; y++) {
    const dy = y - (center - 0.5);
    if (Math.abs(dy) > radius) continue;
    const halfWidth = Math.sqrt(radius * radius - dy * dy);
    const x = Math.floor(center - halfWidth);
    const w = Math.ceil(2 * halfWidth);
    mask.push({ x, y, width: w, height: 1 });
  }

  return mask;
}

function createWindow() {
  const { width: screenWidth } = screen.getPrimaryDisplay().workAreaSize;
  const windowSize = 280;

  mainWindow = new BrowserWindow({
    width: windowSize,
    height: windowSize,
    x: screenWidth - windowSize - 40,
    y: 60,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  mainWindow.loadFile('index.html');
  mainWindow.setAlwaysOnTop(true, 'screen-saver');

  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.setShape(createCircularMask(windowSize));
  });
}

ipcMain.on('show-context-menu', () => {
  buildContextMenu().popup({ window: mainWindow });
});

ipcMain.on('quit', () => app.quit());

ipcMain.on('move-window', (_event, dx, dy) => {
  const [x, y] = mainWindow.getPosition();
  mainWindow.setPosition(x + dx, y + dy);
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
