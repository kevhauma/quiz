// Short game cues, synthesized with the Web Audio API. No audio files, so nothing to license and nothing of Buzz!'s.
// The context starts suspended until a user gesture unlocks it (browser autoplay policy); cues are silent until then.
let ctx: AudioContext | null = null;
const context = () => (ctx ??= new AudioContext());

export const unlockSound = () => {
  const c = context();
  if (c.state === "suspended") void c.resume();
};

const note = (c: AudioContext, freq: number, start: number, dur: number, peak = 0.16) => {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "triangle";
  osc.frequency.value = freq;
  const at = c.currentTime + start;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(peak, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(at);
  osc.stop(at + dur);
};

// Each cue is a short run of [frequency, start, duration, peak?] notes.
const CUES = {
  question: [[523, 0, 0.18], [784, 0.12, 0.26]],
  reveal: [[784, 0, 0.14], [988, 0.14, 0.14], [1319, 0.28, 0.5]],
  podium: [[523, 0, 0.16], [659, 0.14, 0.16], [784, 0.28, 0.18], [1047, 0.42, 0.6]],
  emoji: [[1568, 0, 0.08, 0.06]],
  answer: [[880, 0, 0.1, 0.1]],
  allAnswered: [[659, 0, 0.12], [880, 0.1, 0.12], [1109, 0.2, 0.12], [1319, 0.3, 0.45, 0.22], [659, 0.3, 0.45, 0.12]],
} satisfies Record<string, [number, number, number, number?][]>;

export type Cue = keyof typeof CUES;

export const playCue = (name: Cue) => {
  const c = context();
  if (c.state !== "running") return;
  (CUES[name] as [number, number, number, number?][]).forEach(([freq, start, dur, peak]) => note(c, freq, start, dur, peak));
};
