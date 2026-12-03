export const MONITOR_VOLUME = 0.75;
const EFFECT_VOLUME = 0.65;
const PREFERENCE = "proxy-gatekeeper.sound.v1";
let context: AudioContext | null = null;
let bus: GainNode | null = null;
let enabled = true;
try { enabled = localStorage.getItem(PREFERENCE) !== "off"; } catch { /* 기본 설정을 사용합니다. */ }

export function isSoundEnabled() { return enabled; }
export function setSoundEnabled(value: boolean) {
  enabled = value;
  try { localStorage.setItem(PREFERENCE, value ? "on" : "off"); } catch { /* 현재 접속에서는 설정을 유지합니다. */ }
  if (context && bus) bus.gain.setTargetAtTime(value ? 1 : 0, context.currentTime, 0.005);
}

// 브라우저의 자동 재생 제한 때문에 사용자 클릭에서 먼저 오디오를 준비합니다.
export function primeAudio(): AudioContext | null {
  if (!enabled || typeof AudioContext === "undefined") return null;
  try {
    if (!context) {
      context = new AudioContext();
      bus = context.createGain();
      bus.connect(context.destination);
    }
    if (context.state === "suspended") void context.resume().catch(() => {});
    return context;
  } catch { return null; }
}

function tone(ctx: BaseAudioContext, output: AudioNode, start: number, duration: number, from: number, to: number, volume: number, type: OscillatorType = "sine") {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.012, duration / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(output);
  oscillator.start(start); oscillator.stop(start + duration + 0.01);
  oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  return oscillator;
}

// 실시간 재생과 오프라인 음원 검증에서 같은 전원 켜짐 소리를 사용합니다.
export function scheduleMonitorPower(ctx: BaseAudioContext, output: AudioNode, start: number, duration = 0.9) {
  const nodes: AudioScheduledSourceNode[] = [];
  nodes.push(tone(ctx, output, start, duration * 0.85, 160, 160, 0.10));
  nodes.push(tone(ctx, output, start + duration * 0.04, duration * 0.4, 1000, 1000, 0.035));
  const length = Math.ceil(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < length; index++) data[index] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource(); noise.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = "bandpass"; filter.Q.value = 0.7;
  filter.frequency.setValueAtTime(280, start); filter.frequency.exponentialRampToValueAtTime(1900, start + duration);
  const gain = ctx.createGain(); gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(0.16, start + duration * 0.3);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  noise.connect(filter).connect(gain).connect(output);
  noise.start(start); noise.stop(start + duration);
  noise.onended = () => { noise.disconnect(); filter.disconnect(); gain.disconnect(); };
  nodes.push(noise);
  return () => nodes.forEach((node) => { try { node.stop(); } catch { /* 이미 종료된 노드입니다. */ } });
}

export function playMonitorPower(duration = 0.9): () => void {
  if (!enabled || !context) return () => {};
  const ctx = context;
  const master = ctx.createGain(); master.gain.value = MONITOR_VOLUME; master.connect(bus ?? ctx.destination);
  const stop = scheduleMonitorPower(ctx, master, ctx.currentTime + 0.008, duration);
  const cleanup = window.setTimeout(() => master.disconnect(), duration * 1000 + 100);
  return () => { stop(); window.clearTimeout(cleanup); master.disconnect(); };
}

type Sound = "click" | "briefing" | "approve" | "block" | "error" | "complete" | "alarm";
export function playSound(name: Sound) {
  if (name === "alarm" && (!context || context.state !== "running")) return;
  const ctx = primeAudio();
  if (!ctx) return;
  const master = ctx.createGain(); master.gain.value = EFFECT_VOLUME; master.connect(bus ?? ctx.destination);
  const start = ctx.currentTime + 0.005;
  // 음높이를 오르내리지 않고 짧고 일정한 음으로 조작을 구분합니다.
  if (name === "alarm") {
    for (const delay of [0, 0.2, 0.4]) tone(ctx, master, start + delay, 0.12, 680, 680, 0.14);
  }
  if (name === "click") tone(ctx, master, start, 0.025, 900, 900, 0.10, "triangle");
  if (name === "briefing") tone(ctx, master, start, 0.18, 480, 480, 0.14);
  if (name === "approve") tone(ctx, master, start, 0.10, 660, 660, 0.13);
  if (name === "complete") tone(ctx, master, start, 0.28, 600, 600, 0.14);
  if (name === "block") tone(ctx, master, start, 0.14, 240, 240, 0.14, "triangle");
  if (name === "error") { tone(ctx, master, start, 0.09, 180, 180, 0.12); tone(ctx, master, start + 0.15, 0.12, 180, 180, 0.12); }
  window.setTimeout(() => master.disconnect(), 700);
}
