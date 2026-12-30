// GameMonetize SDK. Sem ele (bloqueador de anúncio, sem internet), o jogo segue igual.
(function () {
  var portal = window.arcanaPortal;
  window.SDK_OPTIONS = {
    gameId: 'qqzuon1jab7n1jznnznfl2x3y8uhyrke',
    onEvent: function (event) {
      if (event.name === 'SDK_GAME_PAUSE') portal.hold('ad', true);
      if (event.name === 'SDK_GAME_START') portal.hold('ad', false);
    },
  };
  window.arcanaAd = function () {
    try {
      if (window.sdk && window.sdk.showBanner) window.sdk.showBanner();
    } catch (error) {
      console.warn('GameMonetize sem anúncio', error);
    }
  };
  portal.script('https://api.gamemonetize.com/sdk.js');
})();
