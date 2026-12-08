const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const CONFIG_PATH = () => path.join(app.getPath('userData'), 'ortho-desktop-config.json');

function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH(), 'utf8'));
  } catch {
    return { packsFolder: null };
  }
}

function writeConfig(next) {
  fs.mkdirSync(path.dirname(CONFIG_PATH()), { recursive: true });
  fs.writeFileSync(CONFIG_PATH(), JSON.stringify(next, null, 2), 'utf8');
}

function listPacksInFolder(folderPath) {
  if (!folderPath || !fs.existsSync(folderPath)) return [];
  return fs
    .readdirSync(folderPath)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.replace(/\.json$/, ''));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1480,
    height: 920,
    minWidth: 1080,
    minHeight: 720,
    title: 'OrthoAtlas — Orthopaedic Surgical Dissection Lab',
    backgroundColor: '#0b1220',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const devUrl = process.env.ORTHOATLAS_DEV_URL;
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

ipcMain.handle('ortho:selectPacksFolder', async () => {
  const res = await dialog.showOpenDialog({
    title: 'Select BodyBook10-data/packs Folder',
    properties: ['openDirectory'],
  });
  if (res.canceled || !res.filePaths[0]) return null;

  let chosen = res.filePaths[0];
  // If user selected the repository root instead of the /packs subfolder, resolve /packs automatically
  const subPacks = path.join(chosen, 'packs');
  if (fs.existsSync(subPacks) && fs.statSync(subPacks).isDirectory()) {
    chosen = subPacks;
  }

  writeConfig({ packsFolder: chosen });
  return { folderPath: chosen, packs: listPacksInFolder(chosen) };
});

ipcMain.handle('ortho:getSavedPacksFolder', async () => {
  const cfg = readConfig();
  if (!cfg.packsFolder || !fs.existsSync(cfg.packsFolder)) return null;
  return { folderPath: cfg.packsFolder, packs: listPacksInFolder(cfg.packsFolder) };
});

ipcMain.handle('ortho:readPackFile', async (_event, fileName) => {
  if (typeof fileName !== 'string' || !/^[a-z0-9_]+\.(json|bin)$/i.test(fileName)) {
    return null;
  }
  const cfg = readConfig();
  if (!cfg.packsFolder) return null;
  const fullPath = path.join(cfg.packsFolder, fileName);
  if (!fs.existsSync(fullPath)) return null;
  const buf = fs.readFileSync(fullPath);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
});

ipcMain.handle('ortho:saveBlenderScript', async (_event, scriptContent) => {
  if (typeof scriptContent !== 'string') return null;
  const res = await dialog.showSaveDialog({
    title: 'Save Z-Anatomy Regional Export Script',
    defaultPath: 'export_z_anatomy_regions.py',
    filters: [{ name: 'Python Script', extensions: ['py'] }],
  });
  if (res.canceled || !res.filePath) return null;
  fs.writeFileSync(res.filePath, scriptContent, 'utf8');
  return res.filePath;
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
