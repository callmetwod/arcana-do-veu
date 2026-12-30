// GamePix SDK v3, com o ciclo de vida manual. A tag do SDK é o primeiro script da página,
// porque é ela que guarda o progresso do localStorage.
(function () {
  var portal = window.arcanaPortal;
  var ready = false;
  var started = false;
  var playing = false;
  var waiting = false;

  if (!window.GamePix) return;
  function call(fn) {
    try {
      return fn(window.GamePix);
    } catch (error) {
      console.warn('GamePix', error);
    }
  }
  function start() {
    if (!ready || !playing || started) return;
    started = true;
    call(function (g) {
      g.lifecycle.gameStart();
    });
  }

  call(function (g) {
    g.events.on('pause', function () {
      portal.hold('portal', true);
    });
    g.events.on('resume', function () {
      portal.hold('portal', false);
    });
    // Botão de som do portal: cala ou devolve o som sem pausar a partida.
    g.events.on('soundOff', function () {
      dispatchEvent(new CustomEvent('arcana:mute', { detail: true }));
    });
    g.events.on('soundOn', function () {
      dispatchEvent(new CustomEvent('arcana:mute', { detail: false }));
    });
  });
  window.arcanaPlay = function (on) {
    playing = on;
    start();
  };
  window.arcanaReady = function () {
    call(function (g) {
      g.lifecycle.loading(100);
      Promise.resolve(g.lifecycle.loaded()).then(function () {
        ready = true;
        start();
      });
    });
  };
  // Só entre uma partida e outra. As pausas do anúncio o SDK mesmo pede.
  window.arcanaAd = function (type) {
    if (type !== 'next' || !ready || waiting) return;
    waiting = true;
    call(function (g) {
      var done = function () {
        waiting = false;
      };
      Promise.resolve(g.ads.interstitial()).then(done, done);
    });
  };
})();
