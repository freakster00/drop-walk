import { G } from "./save";

let AC: AudioContext | null = null;
export function beep(f = 660, dur = 0.08, type: OscillatorType = "sine", vol = 0.08, slide = 0) {
  // browsers block sound until the visitor has tapped or pressed something
  if (!G.snd || navigator.userActivation?.hasBeenActive === false) return;
  try {
    AC = AC || new (window.AudioContext || (window as any).webkitAudioContext)();
    const o = AC.createOscillator(),
      g = AC.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, AC.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, AC.currentTime + dur);
    g.gain.setValueAtTime(vol, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + dur);
    o.connect(g).connect(AC.destination);
    o.start();
    o.stop(AC.currentTime + dur);
  } catch (e) {}
}
export const sfx = {
  coin: () => {
    beep(988, 0.07, "square", 0.05);
    setTimeout(() => beep(1319, 0.12, "square", 0.05), 60);
  },
  spin: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.1, "triangle", 0.07), i * 70)),
  throw: () => beep(400, 0.25, "sine", 0.06, 2.2),
  hit: () => beep(200, 0.12, "square", 0.07),
  shake: () => beep(300, 0.06, "triangle", 0.07),
  win: () => [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => beep(f, 0.14, "square", 0.05), i * 90)),
  fail: () => beep(330, 0.3, "sawtooth", 0.05, 0.5),
  lvl: () => [523, 784, 1047, 1319, 1568].forEach((f, i) => setTimeout(() => beep(f, 0.12, "triangle", 0.07), i * 80)),
  tap: () => beep(880, 0.04, "sine", 0.04),
};
