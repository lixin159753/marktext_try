const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const yaml = require('js-yaml');

// 设置文件路径
const settingsPath = path.join(app.getPath('userData'), 'settings.yaml');

// 确保用户数据目录存在
const ensureUserDataDir = () => {
    const userDataDir = app.getPath('userData');
    if (!fs.existsSync(userDataDir)) {
        fs.mkdirSync(userDataDir, { recursive: true });
    }
};

// 读取设置文件
const readSettings = () => {
    ensureUserDataDir();
    
    console.log('读取设置文件:', settingsPath);
    
    // 如果设置文件不存在，复制默认设置文件
    if (!fs.existsSync(settingsPath)) {
        console.log('设置文件不存在，创建默认设置文件');
        const defaultSettingsPath = path.join(__dirname, 'settings.yaml');
        if (fs.existsSync(defaultSettingsPath)) {
            console.log('复制默认设置文件:', defaultSettingsPath, '->', settingsPath);
            fs.copyFileSync(defaultSettingsPath, settingsPath);
        } else {
            console.log('默认设置文件也不存在，使用内置默认设置');
            // 如果默认设置文件也不存在，创建一个空的设置对象
            return {
                app: {
                    defaultMode: 'ir',
                    defaultTheme: 'light',
                    defaultSavePath: app.getPath('documents')
                },
                shortcuts: {
                    'new-file': 'Ctrl+N',
                    'open-file': 'Ctrl+O',
                    'save-file': 'Ctrl+S',
                    'save-as': 'Ctrl+Shift+S',
                    'export-html': 'Ctrl+E',
                    'export-pdf': 'Ctrl+P',
                    'add-tab': 'Ctrl+T',
                    'close-tab': 'Ctrl+W',
                    'switch-to-edit': 'Ctrl+1',
                    'switch-to-file-tree': 'Ctrl+2',
                    'switch-to-snippets': 'Ctrl+3'
                },
                ai: {
                    apiKey: '',
                    apiProvider: 'openai',
                    model: 'gpt-3.5-turbo'
                },
                lastOpened: {
                    filePath: '',
                    directoryPath: ''
                }
            };
        }
    }
    
    try {
        console.log('读取设置文件内容');
        const settingsContent = fs.readFileSync(settingsPath, 'utf8');
        console.log('解析YAML内容');
        const settings = yaml.load(settingsContent);
        console.log('设置文件读取成功:', settings);
        return settings;
    } catch (error) {
        console.error('读取设置文件失败:', error);
        // 如果读取失败，返回默认设置
        return {
            app: {
                defaultMode: 'ir',
                defaultTheme: 'light',
                defaultSavePath: app.getPath('documents')
            },
            shortcuts: {
                'new-file': 'Ctrl+N',
                'open-file': 'Ctrl+O',
                'save-file': 'Ctrl+S',
                'save-as': 'Ctrl+Shift+S',
                'export-html': 'Ctrl+E',
                'export-pdf': 'Ctrl+P',
                'add-tab': 'Ctrl+T',
                'close-tab': 'Ctrl+W',
                'switch-to-edit': 'Ctrl+1',
                'switch-to-file-tree': 'Ctrl+2',
                'switch-to-snippets': 'Ctrl+3'
            },
            ai: {
                apiKey: '',
                apiProvider: 'openai',
                model: 'gpt-3.5-turbo'
            },
            lastOpened: {
                filePath: '',
                directoryPath: ''
            }
        };
    }
};

// 写入设置文件
const writeSettings = (settings) => {
    ensureUserDataDir();
    
    try {
        // 确保设置对象结构完整
        const completeSettings = {
            app: settings.app || {
                defaultMode: 'ir',
                defaultTheme: 'light',
                defaultSavePath: app.getPath('documents')
            },
            shortcuts: settings.shortcuts || {
                'new-file': 'Ctrl+N',
                'open-file': 'Ctrl+O',
                'save-file': 'Ctrl+S',
                'save-as': 'Ctrl+Shift+S',
                'export-html': 'Ctrl+E',
                'export-pdf': 'Ctrl+P',
                'add-tab': 'Ctrl+T',
                'close-tab': 'Ctrl+W',
                'switch-to-edit': 'Ctrl+1',
                'switch-to-file-tree': 'Ctrl+2',
                'switch-to-snippets': 'Ctrl+3'
            },
            ai: settings.ai || {
                apiKey: '',
                apiProvider: 'openai',
                model: 'gpt-3.5-turbo'
            },
            lastOpened: settings.lastOpened || {
                filePath: '',
                directoryPath: ''
            }
        };
        
        // 生成YAML内容并写入文件
        const settingsContent = yaml.dump(completeSettings, { indent: 2 });
        fs.writeFileSync(settingsPath, settingsContent, 'utf8');
        console.log('设置文件已完整重写:', settingsPath);
        return true;
    } catch (error) {
        console.error('写入设置文件失败:', error);
        return false;
    }
};

// 读取设置
let settings = readSettings();

let mainWindow;
let currentFilePath = null;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1000,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            enableRemoteModule: false
        }
    });

    mainWindow.loadFile('index.html');

    mainWindow.on('closed', function () {
        mainWindow = null;
    });

    createMenu();
}

function createMenu() {
    const template = [
        {
            label: '文件',
            submenu: [
                {
                    label: '新建',
                    accelerator: 'CmdOrCtrl+N',
                    click() {
                        mainWindow.webContents.send('new-file');
                        currentFilePath = null;
                    }
                },
                {
                    label: '打开',
                    accelerator: 'CmdOrCtrl+O',
                    click() {
                        openFile();
                    }
                },
                {
                    label: '保存',
                    accelerator: 'CmdOrCtrl+S',
                    click() {
                        saveFile();
                    }
                },
                {
                    label: '另存为',
                    accelerator: 'CmdOrCtrl+Shift+S',
                    click() {
                        saveFileAs();
                    }
                },
                { type: 'separator' },
                {
                    label: '退出',
                    accelerator: 'CmdOrCtrl+Q',
                    click() {
                        app.quit();
                    }
                }
            ]
        },
        {
            label: '编辑',
            submenu: [
                { label: '撤销', accelerator: 'CmdOrCtrl+Z', role: 'undo' },
                { label: '重做', accelerator: 'CmdOrCtrl+Y', role: 'redo' },
                { type: 'separator' },
                { label: '剪切', accelerator: 'CmdOrCtrl+X', role: 'cut' },
                { label: '复制', accelerator: 'CmdOrCtrl+C', role: 'copy' },
                { label: '粘贴', accelerator: 'CmdOrCtrl+V', role: 'paste' },
                { label: '删除', role: 'delete' },
                { type: 'separator' },
                { label: '全选', accelerator: 'CmdOrCtrl+A', role: 'selectAll' }
            ]
        },
        {
            label: '视图',
            submenu: [
                { label: '刷新', accelerator: 'CmdOrCtrl+R', role: 'reload' },
                { label: '切换开发者工具', accelerator: 'CmdOrCtrl+Shift+I', role: 'toggleDevTools' },
                { type: 'separator' },
                { label: '全屏', accelerator: 'F11', role: 'togglefullscreen' }
            ]
        }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
}

function openFile() {
    const options = {
        title: '打开文件',
        filters: [
            { name: 'Markdown 文件', extensions: ['md', 'markdown'] },
            { name: '所有文件', extensions: ['*'] }
        ]
    };

    dialog.showOpenDialog(mainWindow, options).then(result => {
        if (!result.canceled && result.filePaths.length > 0) {
            const filePath = result.filePaths[0];
            currentFilePath = filePath;
            const content = fs.readFileSync(filePath, 'utf8');
            mainWindow.webContents.send('file-opened', { path: filePath, content });
        }
    });
}

function saveFile() {
    if (currentFilePath) {
        mainWindow.webContents.send('request-content', 'save');
    } else {
        saveFileAs();
    }
}

function saveFileAs() {
    const options = {
        title: '保存文件',
        defaultPath: 'untitled.md',
        filters: [
            { name: 'Markdown 文件', extensions: ['md', 'markdown'] }
        ]
    };

    dialog.showSaveDialog(mainWindow, options).then(result => {
        if (!result.canceled) {
            currentFilePath = result.filePath;
            mainWindow.webContents.send('request-content', 'save');
        }
    });
}

app.on('ready', createWindow);

app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', function () {
    if (mainWindow === null) {
        createWindow();
    }
});

ipcMain.on('save-content', (event, content) => {
    if (currentFilePath) {
        fs.writeFileSync(currentFilePath, content, 'utf8');
    }
});

ipcMain.on('get-current-file', (event) => {
    event.reply('current-file', currentFilePath);
});

ipcMain.on('export-pdf', (event, content) => {
    const options = {
        title: 'Save PDF',
        defaultPath: 'export.pdf',
        filters: [
            { name: 'PDF Files', extensions: ['pdf'] }
        ]
    };

    dialog.showSaveDialog(mainWindow, options).then(result => {
        if (!result.canceled) {
            const filePath = result.filePath;
            // 使用 webContents.printToPDF 方法导出 PDF
            mainWindow.webContents.printToPDF({}).then(data => {
                fs.writeFile(filePath, data, (error) => {
                    if (error) {
                        console.error('Failed to save PDF:', error);
                    }
                });
            }).catch(error => {
                console.error('Failed to generate PDF:', error);
            });
        }
    });
});

// 监听获取设置请求
ipcMain.handle('get-settings', async () => {
    return settings;
});

// 监听保存设置请求
ipcMain.handle('save-settings', async (event, newSettings) => {
    // 完整更新设置对象，确保所有字段都被覆盖
    settings = {
        ...settings,
        ...newSettings
    };
    // 重写整个设置文件
    const success = writeSettings(settings);
    return { success };
});

// 监听获取上次打开的目录请求
ipcMain.handle('get-last-directory', async () => {
    return settings.lastOpened.directoryPath;
});

// 监听更新上次打开的文件路径请求
ipcMain.handle('update-last-opened', async (event, { filePath, directoryPath }) => {
    // 更新上次打开的文件路径
    if (filePath) {
        settings.lastOpened.filePath = filePath;
    }
    if (directoryPath) {
        settings.lastOpened.directoryPath = directoryPath;
    }
    // 重写整个设置文件
    const success = writeSettings(settings);
    return { success };
});

ipcMain.handle('browse-save-path', async () => {
    const options = {
        title: '选择默认保存位置',
        properties: ['openDirectory']
    };

    const result = await dialog.showOpenDialog(mainWindow, options);
    if (!result.canceled && result.filePaths.length > 0) {
        return result.filePaths[0];
    }
    return null;
});

ipcMain.handle('browse-file-tree-root', async () => {
    const options = {
        title: '选择文件树根目录',
        properties: ['openDirectory']
    };

    const result = await dialog.showOpenDialog(mainWindow, options);
    if (!result.canceled && result.filePaths.length > 0) {
        return result.filePaths[0];
    }
    return null;
});

ipcMain.handle('get-file-tree', async (event, path) => {
            try {
                const fs = require('fs');
                const pathModule = require('path');
                
                function getFileTree(dirPath) {
                    const items = [];
                    const files = fs.readdirSync(dirPath);
                    
                    files.forEach(file => {
                        const filePath = pathModule.join(dirPath, file);
                        const stats = fs.statSync(filePath);
                        
                        const item = {
                            name: file,
                            path: filePath,
                            isDirectory: stats.isDirectory()
                        };
                        
                        if (stats.isDirectory()) {
                            item.children = getFileTree(filePath);
                        }
                        
                        items.push(item);
                    });
                    return items;
                }
                
                return getFileTree(path);
            } catch (error) {
                console.error('Error getting file tree:', error);
                return [];
            }
        });
        
        // 创建文件
        ipcMain.handle('create-file', async (event, filePath, content = '') => {
            try {
                const fs = require('fs');
                const path = require('path');
                
                // 确保目录存在
                const dirPath = path.dirname(filePath);
                if (!fs.existsSync(dirPath)) {
                    fs.mkdirSync(dirPath, { recursive: true });
                }
                
                fs.writeFileSync(filePath, content, 'utf8');
                console.log('创建文件成功:', filePath);
                return { success: true, message: '文件创建成功' };
            } catch (error) {
                console.error('Error creating file:', error);
                return { success: false, message: error.message };
            }
        });