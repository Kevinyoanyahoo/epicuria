let context;
let source;
let element;

// Les navigateurs de téléphone n'ouvrent le son qu'après un vrai geste : on
// débloque le contexte à ce moment-là avec un silence, sinon rien ne sort.
export function unlockSpeech() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  if (!context) {
    try {
      context = new Context();
      const silent = context.createBuffer(1, 1, 22050);
      const kick = context.createBufferSource();
      kick.buffer = silent;
      kick.connect(context.destination);
      kick.start(0);
    } catch (e) {
      context = null;
    }
  }
  if (context && context.state === 'suspended') context.resume().catch(() => {});
}

export function stopSpeech() {
  if (source) { source.stop(); source.disconnect(); source = null; }
  if (element) { element.pause(); element = null; }
  window.speechSynthesis?.cancel();
}

export async function playSpeech(url, isCurrent) {
  if (!context) unlockSpeech();
  if (context && context.state === 'suspended') {
    try { await context.resume(); } catch (e) {}
  }
  if (context && context.state === 'running') {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Audio indisponible.');
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      if (!isCurrent()) return;
      source = context.createBufferSource();
      source.buffer = buffer; source.connect(context.destination); source.start();
      const playing = source;
      source.onended = () => { if (source === playing) { source = null; playing.disconnect(); } };
      return;
    } catch (e) {
      // Décodage refusé par le navigateur : on joue le fichier directement.
    }
  }
  await new Promise((resolve, reject) => {
    const audio = new Audio(url);
    element = audio;
    const done = () => { if (element === audio) element = null; };
    audio.onended = () => { done(); resolve(); };
    audio.onerror = () => { done(); reject(new Error('Audio indisponible.')); };
    if (!isCurrent()) { done(); return resolve(); }
    const played = audio.play();
    if (played && played.catch) played.catch((e) => { done(); reject(e); });
  });
}