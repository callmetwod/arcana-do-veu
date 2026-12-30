// Base dos adaptadores de portal: junta os motivos para pausar (anúncio, portal, janela fora
// de foco), para um deles acabar sem desfazer os outros.
(function () {
  var why = {};
  var held = false;
  function hold(reason, on) {
    why[reason] = !!on;
    var next = Object.keys(why).some(function (key) {
      return why[key];
    });
    if (next === held) return;
    held = next;
    dispatchEvent(new CustomEvent('arcana:hold', { detail: held }));
  }
  function script(src, onload) {
    var tag = document.createElement('script');
    tag.src = src;
    tag.async = true;
    tag.onload = onload || null;
    document.head.appendChild(tag);
  }
  window.arcanaPortal = { hold: hold, script: script };

  addEventListener('blur', function () {
    hold('away', true);
  });
  addEventListener('focus', function () {
    hold('away', false);
  });
  addEventListener('pointerdown', function () {
    hold('away', false);
  });
  document.addEventListener('visibilitychange', function () {
    hold('away', document.hidden);
  });
})();
