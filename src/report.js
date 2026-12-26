// Mostra o erro na própria tela: no celular não há console, e um print resolve o mistério.
let shown = false;

export function describe(error) {
  const where = String(error?.stack ?? '').match(/([\w-]+\.js):(\d+):(\d+)/);
  const message = String(error?.message ?? error);
  return where ? `${message} (${where[1]}:${where[2]})` : message;
}

export function report(error) {
  console.error(error);
  if (shown) return;
  shown = true;
  const box = document.createElement('button');
  box.id = 'bug';
  box.textContent = `Deu um erro, tire um print: ${describe(error)}`;
  box.onclick = () => {
    box.remove();
    shown = false;
  };
  document.body.appendChild(box);
}

export function watchErrors() {
  addEventListener('error', (e) => report(e.error ?? e.message));
  addEventListener('unhandledrejection', (e) => report(e.reason));
}

// Um enfeite que falha (som, ranking) não pode impedir o resto.
export function attempt(action, fallback) {
  try {
    return action();
  } catch (error) {
    report(error);
    return fallback;
  }
}
