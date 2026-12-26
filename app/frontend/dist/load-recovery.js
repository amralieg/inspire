(function (root) {
  var KEY = 'inspire-load-reload';
  function failedAsset(ev) {
    var t = ev && ev.target;
    return !!t && (t.tagName === 'SCRIPT' || t.tagName === 'LINK') && !!(t.src || t.href);
  }
  function recover(env) {
    var done = false;
    function onFail() {
      if (done || env.mounted()) return;
      done = true;
      if (!env.storage.getItem(KEY)) {
        env.storage.setItem(KEY, '1');
        env.reload();
        return;
      }
      env.showMessage();
    }
    env.listen('error', function (ev) { if (failedAsset(ev)) onFail(); }, true);
    env.listen('vite:preloadError', onFail, false);
    return onFail;
  }
  function boot(win, doc) {
    var shown = false;
    recover({
      storage: win.sessionStorage,
      reload: function () { win.location.reload(); },
      mounted: function () { var r = doc.getElementById('root'); return !!r && r.childNodes.length > 0; },
      listen: function (type, fn, cap) { win.addEventListener(type, fn, cap); },
      showMessage: function () {
        if (shown) return;
        shown = true;
        var r = doc.getElementById('root');
        if (!r) return;
        r.innerHTML = '<div role="alert" style="font-family:sans-serif;color:#fff;padding:48px;text-align:center"><p>Inspire could not finish loading, usually because the network changed.</p><button type="button" id="inspire-reload" style="padding:8px 16px">Reload</button></div>';
        doc.getElementById('inspire-reload').addEventListener('click', function () { win.sessionStorage.removeItem(KEY); win.location.reload(); });
      }
    });
    win.addEventListener('load', function () { setTimeout(function () { if (doc.getElementById('root') && doc.getElementById('root').childNodes.length > 0) win.sessionStorage.removeItem(KEY); }, 3000); });
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { recover: recover, KEY: KEY };
  else boot(root, root.document);
})(typeof window !== 'undefined' ? window : this);
