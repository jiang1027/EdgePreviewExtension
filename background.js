console.log('background.js loaded');

// 创建右键菜单项
chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: 'preview-link',
        title: 'Preview in Sidebar',
        contexts: ['link']  // 只在链接上显示
    });
    
    console.log('Context menu created');
});

// 监听右键菜单点击事件
chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'preview-link') {
        console.log('Preview menu clicked for URL:', info.linkUrl);
        
        // 发送消息到 content script，告诉它预览这个链接
        chrome.tabs.sendMessage(tab.id, {
            action: 'preview-link',
            url: info.linkUrl
        });
    }
});
