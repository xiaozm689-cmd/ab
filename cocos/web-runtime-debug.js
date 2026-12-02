(() => {
  const messages = [];
  const format = (args) => args.map(v => v instanceof Error ? (v.stack || v.message) : String(v)).join(' ');
  const record = (kind, value) => {
    messages.push(kind + ': ' + value);
    if (messages.length > 30) messages.shift();
  };
  const originalError = console.error.bind(console);
  const originalWarn = console.warn.bind(console);
  console.error = (...args) => { record('ERROR', format(args)); originalError(...args); };
  console.warn = (...args) => { record('WARN', format(args)); originalWarn(...args); };
  window.addEventListener('error', event => record('WINDOW ERROR', event.message || event.error || 'unknown error'));
  window.addEventListener('unhandledrejection', event => record('PROMISE REJECTION', String(event.reason?.stack || event.reason || 'unknown rejection')));
  const panel = document.createElement('div');
  panel.id = 'game-startup-diagnostic';
  panel.style.cssText = 'display:block;position:fixed;z-index:2147483647;left:8px;right:8px;top:8px;max-height:55vh;overflow:auto;padding:12px;border-radius:10px;background:#fff4e5;color:#562b00;border:2px solid #e19a35;font:13px/1.4 Arial,sans-serif;text-align:left;white-space:pre-wrap;word-break:break-word;box-shadow:0 4px 18px #0005;pointer-events:none';
  const mount = () => { if (!panel.isConnected) document.body.appendChild(panel); };
  const render = () => {
    mount();
    panel.textContent = 'Color Block 持续诊断（请截图）\\n' +
      '脚本：已加载\\n' +
      '场景标记：' + (window.__COLOR_BLOCK_STAGE__ || '尚未到达 onLoad') + '\\n' +
      'onLoad：' + (!!window.__COLOR_BLOCK_SCENE_READY__) + '\\n' +
      'draw 次数：' + (window.__COLOR_BLOCK_DRAW_COUNT__ ?? '未记录') + '\\n' +
      'update 次数：' + (window.__COLOR_BLOCK_UPDATE_COUNT__ ?? '未记录') + '\\n\\n' +
      (messages.length ? messages.join('\\n\\n') : '未捕获到 warning / error');
  };
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount, { once: true });
  window.setInterval(render, 1000);
  window.setTimeout(render, 10000);
})();