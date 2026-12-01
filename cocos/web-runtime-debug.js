(() => {
  const errors = [];
  const originalError = console.error.bind(console);
  const record = (kind, value) => {
    const message = value instanceof Error ? (value.stack || value.message) : String(value);
    errors.push(kind + ': ' + message);
    if (errors.length > 8) errors.shift();
  };
  console.error = (...args) => {
    record('console.error', args.map(v => v instanceof Error ? (v.stack || v.message) : String(v)).join(' '));
    originalError(...args);
  };
  window.addEventListener('error', event => record('window.error', event.message || event.error || 'unknown error'));
  window.addEventListener('unhandledrejection', event => record('promise', event.reason || 'unknown rejection'));
  const panel = document.createElement('div');
  panel.id = 'game-startup-diagnostic';
  panel.style.cssText = 'display:none;position:fixed;z-index:999999;left:10px;right:10px;top:10px;max-height:55vh;overflow:auto;padding:14px;border-radius:10px;background:#fff4e5;color:#562b00;border:2px solid #e19a35;font:14px/1.45 Arial,sans-serif;text-align:left;white-space:pre-wrap;word-break:break-word;box-shadow:0 4px 18px #0005';
  panel.textContent = '游戏启动尚未完成，正在收集错误信息……';
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(panel));
  window.setTimeout(() => {
    if (window.__COLOR_BLOCK_SCENE_READY__) return;
    if (!panel.isConnected) document.body.appendChild(panel);
    panel.style.display = 'block';
    panel.textContent = 'Color Block 启动诊断\n场景脚本尚未执行 onLoad。\n\n' +
      (errors.length ? errors.join('\n\n') : '暂时没有捕获到 JavaScript 错误。可能是引擎初始化或场景加载卡住。') +
      '\n\n请把这块提示截图发回，我可以据此定位。';
  }, 10000);
})();
