(() => {
  const messages = [];
  const format = (args) => args.map(v => v instanceof Error ? (v.stack || v.message) : String(v)).join(' ');
  const record = (kind, value) => {
    messages.push(kind + ': ' + value);
    if (messages.length > 20) messages.shift();
  };
  const originalError = console.error.bind(console);
  const originalWarn = console.warn.bind(console);
  console.error = (...args) => {
    record('ERROR', format(args));
    originalError(...args);
  };
  console.warn = (...args) => {
    record('WARN', format(args));
    originalWarn(...args);
  };
  window.addEventListener('error', event => record('WINDOW ERROR', event.message || event.error || 'unknown error'));
  window.addEventListener('unhandledrejection', event => record('PROMISE REJECTION', String(event.reason?.stack || event.reason || 'unknown rejection')));
  const panel = document.createElement('div');
  panel.id = 'game-startup-diagnostic';
  panel.style.cssText = 'display:none;position:fixed;z-index:999999;left:10px;right:10px;top:10px;max-height:65vh;overflow:auto;padding:14px;border-radius:10px;background:#fff4e5;color:#562b00;border:2px solid #e19a35;font:14px/1.45 Arial,sans-serif;text-align:left;white-space:pre-wrap;word-break:break-word;box-shadow:0 4px 18px #0005';
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(panel));
  window.setTimeout(() => {
    if (window.__COLOR_BLOCK_SCENE_READY__) return;
    if (!panel.isConnected) document.body.appendChild(panel);
    panel.style.display = 'block';
    panel.textContent = 'Color Block 启动诊断\n场景脚本尚未执行 onLoad。\n\n' +
      (messages.length ? messages.join('\n\n') : '尚未捕获到 warning/error。请检查引擎初始化与场景加载流程。') +
      '\n\n请把这块提示截图发回。';
  }, 10000);
})();