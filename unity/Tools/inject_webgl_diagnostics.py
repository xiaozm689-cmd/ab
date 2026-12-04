#!/usr/bin/env python3
import pathlib
import sys

path = pathlib.Path(sys.argv[1])
html = path.read_text(encoding="utf-8")

needle = "createUnityInstance(canvas, config,"
replacement = "window.__unityDiagCreate(canvas, config,"
if html.count(needle) != 1:
    raise SystemExit("Expected exactly one Unity createUnityInstance call; found %d" % html.count(needle))
if "</body>" not in html:
    raise SystemExit("Unity index.html has no closing body tag")

html = html.replace(needle, replacement, 1)

diagnostics = r"""
<script>
(function () {
  var panel = document.createElement("section");
  panel.id = "unity-runtime-diagnostics";
  panel.style.cssText = "position:fixed;z-index:2147483647;top:6px;left:6px;right:6px;max-height:48vh;overflow:auto;background:rgba(12,16,22,.94);color:#f4f7fb;border:1px solid #77808b;border-radius:8px;padding:8px;font:12px/1.45 monospace;white-space:pre-wrap;word-break:break-word;box-sizing:border-box;text-align:left;";
  var head = document.createElement("div");
  head.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;font:bold 13px sans-serif;margin-bottom:5px;";
  head.textContent = "Unity 运行诊断（出错时请截图）";
  var toggle = document.createElement("button");
  toggle.textContent = "收起";
  toggle.style.cssText = "padding:3px 9px;font-size:12px;";
  head.appendChild(toggle);
  var body = document.createElement("div");
  panel.appendChild(head);
  panel.appendChild(body);
  document.addEventListener("DOMContentLoaded", function () {
    if (!panel.isConnected) document.body.appendChild(panel);
  });
  (document.body || document.documentElement).appendChild(panel);
  toggle.onclick = function () {
    body.style.display = body.style.display === "none" ? "block" : "none";
    toggle.textContent = body.style.display === "none" ? "展开" : "收起";
  };

  var lines = [];
  function log(message) {
    var stamp = new Date().toLocaleTimeString();
    lines.push(stamp + "  " + String(message));
    if (lines.length > 35) lines.shift();
    body.textContent = lines.join("\n");
    body.scrollTop = body.scrollHeight;
  }
  window.__unityDiagLog = log;
  log("诊断面板已启动");
  log("设备: " + navigator.userAgent);
  log("视口: " + window.innerWidth + "x" + window.innerHeight);
  window.addEventListener("error", function (event) {
    if (event.target && event.target !== window) {
      log("资源加载失败: " + (event.target.src || event.target.href || event.target.tagName));
    } else {
      log("JavaScript 错误: " + (event.message || "unknown") + " @ " + (event.filename || "") + ":" + (event.lineno || ""));
    }
  }, true);
  window.addEventListener("unhandledrejection", function (event) {
    log("未处理 Promise 错误: " + (event.reason && (event.reason.stack || event.reason.message) || event.reason));
  });
  var oldConsoleError = console.error;
  console.error = function () {
    try { log("console.error: " + Array.prototype.slice.call(arguments).join(" ")); } catch (_) {}
    return oldConsoleError.apply(console, arguments);
  };
  window.__unityDiagCreate = function (canvas, config, onProgress) {
    log("Unity loader 已加载，开始创建 WebGL 实例");
    try {
      return window.createUnityInstance(canvas, config, function (progress) {
        log("Unity 加载进度: " + Math.round(progress * 100) + "%");
        if (onProgress) onProgress(progress);
      }).then(function (instance) {
        window.__unityInstance = instance;
        log("Unity 实例创建成功");
        var gl = canvas && (canvas.getContext("webgl2") || canvas.getContext("webgl"));
        log("WebGL context: " + (gl ? "available" : "not directly queryable"));
        if (canvas) {
          canvas.addEventListener("webglcontextlost", function () { log("WebGL context lost"); });
          canvas.addEventListener("webglcontextrestored", function () { log("WebGL context restored"); });
        }
        return instance;
      }).catch(function (error) {
        log("Unity 实例创建失败: " + (error && (error.stack || error.message) || error));
        throw error;
      });
    } catch (error) {
      log("创建 Unity 实例时抛出异常: " + (error && (error.stack || error.message) || error));
      throw error;
    }
  };
  log("等待 Unity loader...");
})();
</script>
"""

html = html.replace("</body>", diagnostics + "\n</body>", 1)
path.write_text(html, encoding="utf-8")
print("Injected mobile runtime diagnostics into", path)
