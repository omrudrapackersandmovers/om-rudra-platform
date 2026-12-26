const preferenceKey = "om-rudra-alert-sound";
let audioContext;
export function alertSoundEnabled() {
  try { return localStorage.getItem(preferenceKey) !== "off"; } catch { return true; }
}
export function setAlertSoundEnabled(value) {
  try { localStorage.setItem(preferenceKey, value ? "on" : "off"); } catch { /* Current session remains usable. */ }
}
export function prepareAlertSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return Promise.resolve(false);
  try {
    audioContext ||= new Audio();
    return audioContext.resume().then(() => audioContext.state === "running").catch(() => false);
  } catch { return Promise.resolve(false); }
}
export async function playAlertSound() {
  if (!alertSoundEnabled() || !await prepareAlertSound()) return false;
  // An original, brief UI bell, synthesized locally; no tracking or media download.
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const start = audioContext.currentTime;
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(1175, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.12, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
  oscillator.connect(gain); gain.connect(audioContext.destination);
  oscillator.start(start); oscillator.stop(start + 0.44);
  oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  return true;
}
