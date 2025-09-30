console.log('content.js loaded');

function log(messages) {
    console.log(messages);
}

chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
    const img = document.createElement("img");
    img.id = request.imageDivId;
    img.src = request.url;
    img.style = "height: auto; width: 90vw;";
    document.body.prepend(img);

    img.addEventListener("click", () => {
        img.remove();
    }, { once: true });

    sendResponse({ fromcontent: "This message is from content.js" });
});

async function fetchPage(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            log('Network response was not ok: ' + response.statusText);
            return;
        }

        // return raw HTML content in response
        // 
        const text = await response.text();
        log('Fetched page content length: ' + text.length);
        log(text.slice(0, 1000)); 
        return text;

    } catch (error) {
        log('Fetch error: ' + error);
    }
}

async function setupEvents() {
    $(window).on('load', function () {
        log('window loaded');

        // 创建悬浮窗口容器
        const floatingWindow = document.createElement('div');
        floatingWindow.id = "my-floating-window";
        $(floatingWindow).css({
            padding: '5px',
            position: 'fixed',
            top: 0,
            right: '-33.33vw', // 初始位置在屏幕右侧外
            width: '33.33vw', // 视口宽度的1/3
            height: '100vh',   // 视口高度的100%
            zIndex: 9999,
            backgroundColor: 'white',
            boxShadow: '-2px 0 8px rgba(0,0,0,0.3)',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: 'Arial, sans-serif',
            transition: 'right 0.3s ease-in-out' // 添加滑动动画
        });

        // 创建工具栏
        const toolbar = document.createElement('div');
        toolbar.id = "my-floating-toolbar";
        $(toolbar).css({
            width: '100%',
            height: '40px',
            backgroundColor: '#f0f0f0',
            borderBottom: '1px solid #ccc',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 10px',
            boxSizing: 'border-box',
        });

        // 创建标题
        const title = document.createElement('span');
        title.textContent = '页面预览';
        $(title).css({
            fontSize: '14px',
            fontWeight: 'bold',
            color: '#333'
        });

        // 创建关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '×';
        closeButton.id = "close-floating-window";
        $(closeButton).css({
            width: '30px',
            height: '30px',
            backgroundColor: '#ff4444',
            color: 'white',
            border: 'none',
            borderRadius: '50%',
            fontSize: '18px',
            fontWeight: 'bold',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
        });

        // 关闭按钮悬停效果
        $(closeButton).hover(
            function() { $(this).css('backgroundColor', '#ff6666'); },
            function() { $(this).css('backgroundColor', '#ff4444'); }
        );

        // 关闭按钮点击事件 - 带滑动隐藏动画
        $(closeButton).on('click', function() {
            hideFloatingWindow();
        });

        // 组装工具栏
        toolbar.appendChild(title);
        toolbar.appendChild(closeButton);

        // 创建 iframe
        const iframe = document.createElement('iframe');
        iframe.id = "my-iframe";
        $(iframe).css({
            width: '100%',
            height: 'calc(100% - 40px)', // 减去工具栏高度
            border: 'none',
            backgroundColor: 'white'
        });

        // 组装悬浮窗口
        floatingWindow.appendChild(toolbar);
        floatingWindow.appendChild(iframe);

        // 将悬浮窗口添加到页面
        document.body.appendChild(floatingWindow);

        // 默认显示悬浮窗口（滑入动画）
        // showFloatingWindow();
    });

    // 显示悬浮窗口的函数
    function showFloatingWindow() {
        const floatingWindow = $('#my-floating-window');
        floatingWindow.css('right', '0'); // 滑入到正常位置
    }

    // 隐藏悬浮窗口的函数
    function hideFloatingWindow() {
        const floatingWindow = $('#my-floating-window');
        floatingWindow.css('right', '-33.33vw'); // 滑出到右侧外
    }

    $(document).on('click', 'a', async function (e) {
        const href = e.currentTarget.href;
        log('link clicked: ' + $(e.target).text());

        // 显示悬浮窗口（滑入动画）
        showFloatingWindow();

        // 更新工具栏标题
        const floatingWindow = $('#my-floating-window');
        const title = floatingWindow.find('span').first();
        title.text('加载中...');

        fetchPage(href).then(content => {
            const iframe = $('#my-iframe')[0];
            if (iframe) {
                // 获取基础 URL
                const baseUrl = new URL(href).origin + new URL(href).pathname.substring(0, new URL(href).pathname.lastIndexOf('/') + 1);
                
                // 添加 base 标签和 CSP
                let modifiedHtml = content;
                const cspMeta = `<meta http-equiv="Content-Security-Policy" content="default-src *; script-src * 'unsafe-inline' 'unsafe-eval'; style-src * 'unsafe-inline';">`;
                
                if (modifiedHtml.includes('<head>')) {
                    modifiedHtml = modifiedHtml.replace('<head>', `<head><base href="${baseUrl}">${cspMeta}`);
                } else {
                    modifiedHtml = `<head><base href="${baseUrl}">${cspMeta}</head>` + modifiedHtml;
                }

                // 使用 srcdoc 加载内容
                iframe.srcdoc = modifiedHtml;

                // 更新工具栏标题
                const pageTitle = new URL(href).hostname;
                title.text(pageTitle);
            }
        })
        .catch (error => {
            log('Error fetching page: ' + error);
            
            // 错误时显示提示
            const title = floatingWindow.find('span').first();
            title.text('加载失败');
        });

        log('click event handler finished.');
        e.preventDefault(); // 阻止默认链接跳转
        return false; // 防止事件冒泡
    });
}

setupEvents();

