// Actions des panneaux de croissance : un registre global, appelé depuis le HTML
// des feuilles (`onclick="__epAct.nom()"`), pour éviter d'attacher chaque bouton.
export function bind(name, fn) {
  const reg = window.__epAct || (window.__epAct = {});
  reg[name] = fn;
  return `__epAct.${name}()`;
}

export function call(name, ...args) {
  const reg = window.__epAct || {};
  const fn = reg[name];
  if (typeof fn !== 'function') return false;
  fn(...args);
  return true;
}

export function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function fmt(n) {
  return Math.round(Number(n) || 0).toLocaleString('fr-FR');
}