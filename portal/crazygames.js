// CrazyGames SDK v3. A tag do SDK entra no index.html pelo build. Sem ele (bloqueador de
// anúncio, fora do site), o jogo segue igual.
(function () {
  var portal = window.arcanaPortal;
  var sdk = null;
  var playing = false;
  var ready = false;

  function call(fn) {
    if (!sdk) return;
    try {
      fn(sdk);
    } catch (error) {
      console.warn('CrazyGames', error);
    }
  }
  function mute(settings) {
    dispatchEvent(new CustomEvent('arcana:mute', { detail: !!(settings && settings.muteAudio) }));
  }
  function report() {
    call(function (s) {
      if (playing) s.game.gameplayStart();
      else s.game.gameplayStop();
    });
  }

  window.arcanaPlay = function (on) {
    playing = on;
    report();
  };
  window.arcanaReady = function () {
    ready = true;
    call(function (s) {
      s.game.loadingStop();
    });
  };
  // Só entre uma partida e outra, nunca antes de começar a primeira.
  window.arcanaAd = function (type) {
    if (type !== 'next') return;
    call(function (s) {
      var done = function () {
        portal.hold('ad', false);
      };
      s.ad.requestAd('midgame', {
        adStarted: function () {
          portal.hold('ad', true);
        },
        adFinished: done,
        adError: done,
      });
    });
  };

  var cg = window.CrazyGames && window.CrazyGames.SDK;
  if (!cg) return;
  cg.init()
    .then(function () {
      sdk = cg;
      sdk.game.loadingStart();
      if (ready) sdk.game.loadingStop();
      mute(sdk.game.settings);
      sdk.game.addSettingsChangeListener(mute);
      if (playing) report();
    })
    .catch(function (error) {
      console.warn('CrazyGames indisponível', error);
    });
})();
