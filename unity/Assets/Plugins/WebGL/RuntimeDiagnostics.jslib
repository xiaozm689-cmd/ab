mergeInto(LibraryManager.library, {
  UnityRuntimeDiag: function (messagePtr) {
    var message = UTF8ToString(messagePtr);
    if (typeof window !== "undefined" && typeof window.__unityDiagLog === "function") {
      window.__unityDiagLog(message);
    }
  }
});
