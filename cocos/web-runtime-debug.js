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
  panel.style.cssText = 'display:block;position:fixed;z-index:999999;left:10px;right:10px;top:10px;max-height:65vh;overflow:auto;padding:14px;border-radius:10px;background:#fff4e5;color:#562b00;border:2px solid #e19a35;font:14px/1.45 Arial,sans-serif;text-align:left;white-space:pre-wrap;word-break:break-word;box-shadow:0 4px 18px #0005';
  const mount = () => {
    if (!panel.isConnected) document.body.appendChild(panel);
    panel.textContent = 'Color Block 启动诊断\\n诊断脚本已加载，正在等待 Cocos 场景启动…';
  };
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount, { once: true });
  window.setTimeout(() => {
    if (window.__COLOR_BLOCK_SCENE_READY__) {
      panel.textContent = '诊断脚本正常，BlockPuzzle.onLoad 已执行。';
      window.setTimeout(() => panel.remove(), 2500);
      return;
    }
    mount();
    panel.textContent = 'Color Block 启动诊断\\n场景脚本尚未执行 onLoad。\\n\\n' +
      (messages.length ? messages.join('\\n\\n') : '诊断脚本已运行，但尚未捕获到 warning/error。') +
      '\\n\\n请截图发回。';
  }, 10000);
})();