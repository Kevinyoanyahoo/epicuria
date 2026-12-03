// Petits sons générés (aucun fichier audio) : arrivée d'ascenseur et clic.
let ctx = null;
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch (e) {
      return null;
    }
  }
  return ctx;
}

export function ding(open = true) {
  const a = audio();
  if (!a) return;
  if (a.state === 'suspended') a.resume();
  const t = a.currentTime;
  const freqs = open ? [880, 1320] : [700, 520];
  freqs.forEach((f, i) => {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    const at = t + i * 0.1;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.16, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    o.connect(g);
    g.connect(a.destination);
    o.start(at);
    o.stop(at + 0.32);
  });
}

export function click() {
  const a = audio();
  if (!a) return;
  if (a.state === 'suspended') a.resume();
  const t = a.currentTime;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = 'triangle';
  o.frequency.value = 420;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.08, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  o.connect(g);
  g.connect(a.destination);
  o.start(t);
  o.stop(t + 0.14);
}