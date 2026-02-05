const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    // 文件操作
    newFile: () => ipcRenderer.send('new-file'),
    openFile: () => ipcRenderer.send('open-file'),
    saveFile: () => ipcRenderer.send('save-file'),
    saveFileAs: () => ipcRenderer.send('save-file-as'),
    getCurrentFile: () => ipcRenderer.invoke('get-current-file'),
    
    // 事件监听
    onFileOpened: (callback) => ipcRenderer.on('file-opened', callback),
    onNewFile: (callback) => ipcRenderer.on('new-file', callback),
    onRequestContent: (callback) => ipcRenderer.on('request-content', callback),
    
    // 发送内容
    saveContent: (content) => ipcRenderer.send('save-content', content),
    exportPdf: (content) => ipcRenderer.send('export-pdf', content),
    // 浏览保存路径
    browseSavePath: () => ipcRenderer.invoke('browse-save-path'),
    onSavePathSelected: (callback) => ipcRenderer.on('save-path-selected', callback),
    // 文件树相关
    browseFileTreeRoot: () => ipcRenderer.invoke('browse-file-tree-root'),
    getFileTree: (path) => ipcRenderer.invoke('get-file-tree', path),
    // 文件操作相关
    createFile: (filePath, content) => ipcRenderer.invoke('create-file', filePath, content),
    // 设置相关
    getSettings: () => ipcRenderer.invoke('get-settings'),
    saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
    getLastDirectory: () => ipcRenderer.invoke('get-last-directory'),
    updateLastOpened: (data) => ipcRenderer.invoke('update-last-opened', data)
});