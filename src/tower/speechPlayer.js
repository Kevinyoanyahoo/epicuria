let context;
let source;
export function unlockSpeech() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  context ||= new Context();
  if (context.state === 'suspended') context.resume().catch(() => {});
}
export function stopSpeech() {
  if (source) { source.stop(); source.disconnect(); source = null; }
  window.speechSynthesis?.cancel();
}
export async function playSpeech(url, isCurrent) {
  if (!context || context.state !== 'running') throw new Error('Appuie sur Écouter pour activer la voix.');
  const response = await fetch(url);
  if (!response.ok) throw new Error('Audio indisponible.');
  const buffer = await context.decodeAudioData(await response.arrayBuffer());
  if (!isCurrent()) return;
  source = context.createBufferSource();
  source.buffer = buffer; source.connect(context.destination); source.start();
  const playing = source;
  source.onended = () => { if (source === playing) source = null; playing.disconnect(); };
}