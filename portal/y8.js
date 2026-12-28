// Adaptador do Y8: só entra no pacote desse portal. Sem o SDK (bloqueador de anúncio,
// sem internet), o jogo segue igual, como convidado.
(function () {
  var APP_ID = '6b3289972c7e556fbee8799c';
  var GAME_ID = '315005';
  var sdk = null;

  function hold(on) {
    dispatchEvent(new CustomEvent('arcana:hold', { detail: on }));
  }

  // Chamado pelo jogo nas pausas naturais. Só pausa se o anúncio realmente aparecer.
  window.arcanaAd = function (type, name) {
    if (!sdk) return;
    try {
      var shown = sdk.showAd({
        type: type,
        name: name,
        beforeAd: function () {
          hold(true);
        },
        afterAd: function () {
          hold(false);
        },
        adBreakDone: function () {
          hold(false);
        },
      });
      if (shown && shown.catch) shown.catch(function () {});
    } catch (error) {
      console.warn('Y8 sem anúncio', error);
    }
  };

  addEventListener(
    'y8sdk.ready',
    function () {
      try {
        var next = window.y8.sdk();
        next.init(
          { appId: APP_ID, autoLogin: false },
          { gameId: GAME_ID, preloadAdBreaks: 'on', sound: 'on', onReady: function () {} },
        );
        sdk = next;
      } catch (error) {
        console.warn('Y8 indisponível', error);
      }
    },
    { once: true },
  );
  if (window.y8 && window.y8.emitReadyEvent) window.y8.emitReadyEvent();

  // Fora de foco, o jogo pausa e fica mudo.
  addEventListener('blur', function () {
    hold(true);
  });
  addEventListener('focus', function () {
    hold(false);
  });
  addEventListener('pointerdown', function () {
    hold(false);
  });
  document.addEventListener('visibilitychange', function () {
    hold(document.hidden);
  });

  var script = document.createElement('script');
  script.src = 'https://cdn.y8.com/minimal-sdk/2-0/y8.min.js';
  script.async = true;
  script.onload = function () {
    if (window.y8 && window.y8.emitReadyEvent) window.y8.emitReadyEvent();
  };
  document.head.appendChild(script);
})();
