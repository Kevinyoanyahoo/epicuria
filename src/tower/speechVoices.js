export default function naturalVoice(text, female, language) {
  if (!window.speechSynthesis) return false;
  const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.startsWith(language) && !/espeak|compact|pico|festival|robot/i.test(voice.name));
  const natural = /natural|neural|premium|enhanced|google|siri|denise|henri|am[ée]lie|audrey|thomas/i;
  const femaleNames = /denise|am[ée]lie|audrey|marie|julie|female|google français/i;
  const ranked = voices.filter((voice) => natural.test(voice.name)).sort((a, b) => {
    const score = (voice) => Number(femaleNames.test(voice.name) === female) * 2 + Number(/natural|neural|premium|enhanced/i.test(voice.name)) * 3;
    return score(b) - score(a);
  });
  if (!ranked.length) return false;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = ranked[0]; utterance.lang = ranked[0].lang;
  utterance.rate = 0.98; utterance.pitch = 1; utterance.volume = 1;
  window.speechSynthesis.speak(utterance);
  return true;
}