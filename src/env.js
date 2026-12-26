// No endereço de teste vale tudo liberado, e nada entra no ranking geral.
export const TESTING =
  typeof location !== 'undefined' &&
  (location.hostname === 'raw.githack.com' ||
    (['localhost', '127.0.0.1'].includes(location.hostname) &&
      new URLSearchParams(location.search).has('teste')));
