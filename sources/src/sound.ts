// Musique et bruitages synthétisés : aucun fichier audio à télécharger.
// Une mesure = 8 croches. "." = silence, "-" = note tenue.
type Theme = {
  bpm: number;
  chords: string[];
  lead: string[];
  voice: "marimba" | "flute" | "bell" | "celesta" | "brass" | "pluck";
  back: "strum" | "harp" | "pad" | "pulse";
  drums: string; // 8 pas : k grosse caisse, s caisse claire, h charleston, t tom, c cloche
  level: number;
};
const clearing = {
  chords: ["G", "Em", "C", "D", "G", "Em", "Am", "D"],
  lead: [
    "D5 . B4 D5 G5 - D5 .",
    "E5 . D5 B4 G4 - B4 .",
    "C5 . E5 G5 E5 - C5 .",
    "D5 - A4 . F#5 E5 D5 .",
    "B4 D5 G5 . B5 - G5 .",
    "E5 G5 B5 . A5 - G5 .",
    "C5 E5 A5 . G5 - E5 .",
    "F#5 E5 D5 C5 A4 - D5 .",
  ],
};
export const themes: Record<string, Theme> = {
  menu: {
    ...clearing,
    bpm: 92,
    voice: "celesta",
    back: "harp",
    drums: "........",
    level: 0.8,
  },
  world0: {
    ...clearing,
    bpm: 116,
    voice: "marimba",
    back: "strum",
    drums: "k.h.s.hh",
    level: 1,
  },
  rush: {
    ...clearing,
    bpm: 146,
    voice: "pluck",
    back: "pulse",
    drums: "k.hks.hh",
    level: 1,
  },
  world1: {
    bpm: 104,
    voice: "flute",
    back: "harp",
    drums: "k..hs..h",
    level: 0.95,
    chords: ["D", "A", "Bm", "G", "D", "A", "G", "A"],
    lead: [
      "F#5 - - A5 - - F#5 -",
      "E5 - - C#5 - - A4 -",
      "D5 - - F#5 - - B5 -",
      "A5 - G5 - - - D5 -",
      "F#5 - - A5 - - D6 -",
      "C#6 - - A5 - - E5 -",
      "G5 - - B5 - A5 G5 -",
      "A5 - - - E5 - . .",
    ],
  },
  world2: {
    bpm: 98,
    voice: "bell",
    back: "pad",
    drums: "k..ck.c.",
    level: 1,
    chords: ["Em", "C", "Am", "B", "Em", "G", "Am", "B"],
    lead: [
      "E5 . . B4 . . G4 .",
      "C5 . . G4 . . E4 .",
      "A4 . C5 . E5 . C5 .",
      "B4 . D#5 . F#5 - - .",
      "G5 . . E5 . . B4 .",
      "B4 . D5 . G5 . D5 .",
      "C5 . E5 . A5 . E5 .",
      "D#5 - F#5 - B4 - - .",
    ],
  },
  world3: {
    bpm: 106,
    voice: "celesta",
    back: "harp",
    drums: "c.h.c.hh",
    level: 1,
    chords: ["F", "C", "Dm", "A#", "F", "C", "A#", "C"],
    lead: [
      "A5 . C6 . A5 . F5 .",
      "G5 . E5 . C5 - - .",
      "F5 . A5 . D6 . A5 .",
      "A#5 . A5 . G5 . F5 .",
      "A5 . C6 . F6 . C6 .",
      "E6 . C6 . G5 - - .",
      "D6 . A#5 . F5 . G5 .",
      "G5 . E5 . G5 . C6 .",
    ],
  },
  world4: {
    bpm: 128,
    voice: "brass",
    back: "pulse",
    drums: "k.t.s.tt",
    level: 0.9,
    chords: ["Dm", "A#", "C", "Am", "Dm", "A#", "Gm", "A"],
    lead: [
      "D5 . D5 F5 . E5 D5 .",
      "F5 . D5 A#4 . C5 D5 .",
      "E5 . E5 G5 . F5 E5 .",
      "C5 . A4 C5 E5 - - .",
      "A5 . F5 D5 . F5 A5 .",
      "A#5 . A5 F5 . D5 F5 .",
      "G5 . A#5 G5 . D5 G5 .",
      "A5 - G5 - E5 - C#5 .",
    ],
  },
  boss: {
    bpm: 148,
    voice: "brass",
    back: "pulse",
    drums: "k.hks.kh",
    level: 1,
    chords: ["Am", "F", "G", "Em", "Am", "F", "Dm", "E"],
    lead: [
      "A4 A4 . C5 . A4 E5 .",
      "F5 . E5 . C5 . A4 .",
      "G4 G4 . B4 . G4 D5 .",
      "E5 . D5 . B4 . G4 .",
      "A5 . E5 . C5 . E5 .",
      "F5 F5 . A5 . F5 C5 .",
      "D5 . F5 . A5 . F5 .",
      "G#5 . E5 . B4 . E5 .",
    ],
  },
};
const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
export const midi = (n: string) => {
  const m = /^([A-G]#?)(\d)$/.exec(n);
  return m ? NOTES.indexOf(m[1]) + 12 * (+m[2] + 1) : NaN;
};
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
export const triad = (c: string) => {
  const minor = c.endsWith("m"),
    root = NOTES.indexOf(minor ? c.slice(0, -1) : c);
  return [root, root + (minor ? 3 : 4), root + 7];
};
export class Sound {
  private ac?: BaseAudioContext;
  private music!: GainNode;
  private tone!: BiquadFilterNode;
  private fx!: GainNode;
  private echo!: GainNode;
  private noise!: AudioBuffer;
  private theme = "";
  private step = 0;
  private due = 0;
  private on = true;
  hurry = 1;
  get context() {
    return this.ac;
  }
  // Les navigateurs n'autorisent le son qu'après un premier geste.
  unlock(ac: BaseAudioContext) {
    if (this.ac) return;
    this.ac = ac;
    const out = ac.createDynamicsCompressor();
    out.threshold.value = -14;
    out.ratio.value = 5;
    // Limiteur final : jamais de saturation, même quand tout sonne en même temps.
    const lid = ac.createDynamicsCompressor();
    lid.threshold.value = -5;
    lid.knee.value = 2;
    lid.ratio.value = 20;
    lid.attack.value = 0.001;
    lid.release.value = 0.08;
    const trim = ac.createGain();
    trim.gain.value = 0.72;
    out.connect(lid).connect(trim).connect(ac.destination);
    this.music = ac.createGain();
    this.music.gain.value = 0.62;
    this.tone = ac.createBiquadFilter();
    this.tone.type = "lowpass";
    this.tone.frequency.value = 9000;
    this.tone.connect(this.music).connect(out);
    this.fx = ac.createGain();
    this.fx.gain.value = 1.9;
    this.fx.connect(out);
    this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Petite réverbération de sous-bois.
    const room = ac.createConvolver(),
      ir = ac.createBuffer(2, ac.sampleRate * 1.3, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const a = ir.getChannelData(c);
      for (let i = 0; i < a.length; i++)
        a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 3.2;
    }
    room.buffer = ir;
    this.echo = ac.createGain();
    this.echo.gain.value = 0.22;
    this.echo.connect(room).connect(this.tone);
  }
  mute(off: boolean) {
    this.on = !off;
    if (!this.ac) return;
    this.music.gain.setTargetAtTime(off ? 0 : 0.62, this.ac.currentTime, 0.04);
    this.fx.gain.setTargetAtTime(off ? 0 : 1.9, this.ac.currentTime, 0.02);
  }
  // En pause, la musique passe derrière une cloison au lieu de s'arrêter net.
  soften(on: boolean) {
    if (this.ac)
      this.tone.frequency.setTargetAtTime(
        on ? 650 : 9000,
        this.ac.currentTime,
        0.12,
      );
  }
  play(name: string) {
    if (name === this.theme) return;
    this.theme = name;
    this.step = 0;
    this.due = 0;
  }
  // Appelé à chaque image : programme les notes un quart de seconde à l'avance.
  tick(ahead = 0.25) {
    const ac = this.ac,
      th = themes[this.theme];
    if (!ac || !th || !this.on || ac.state === "suspended") return;
    if (this.due < ac.currentTime) this.due = ac.currentTime + 0.04;
    while (this.due < ac.currentTime + ahead) {
      const len = 30 / (th.bpm * this.hurry);
      this.beat(
        th,
        this.step++,
        this.due + (this.step % 2 ? 0 : len * 0.08),
        len,
      );
      this.due += len;
    }
  }
  private beat(th: Theme, n: number, at: number, len: number) {
    const bar = Math.floor(n / 8) % 8,
      i = n % 8,
      pass = Math.floor(n / 64) % 4,
      chord = triad(th.chords[bar]),
      line = th.lead[bar].split(" ");
    // Un tour sur quatre sans mélodie, pour laisser respirer la boucle.
    if (pass !== 2 && !".-".includes(line[i])) {
      let hold = 1;
      while (line[i + hold] === "-") hold++;
      const m = midi(line[i]);
      this.voice(th.voice, hz(m), at, len * hold, 0.3 * th.level);
      if (pass === 3) this.voice("pluck", hz(m - 12), at, len * hold, 0.1);
    }
    const low = 36 + ((chord[0] + 12 - 4) % 12) + 4;
    if (i === 0 || i === 4 || (i === 6 && bar % 2))
      this.tone1(
        "triangle",
        hz(i === 4 ? low + 7 : low),
        at,
        len * 1.8,
        0.17,
        1100,
      );
    const mid = chord.map((c) => 60 + (c % 12) - (c % 12 > 7 ? 12 : 0));
    if (th.back === "harp" || pass === 2)
      this.voice(
        "pluck",
        hz(mid[[0, 1, 2, 1, 0, 2, 1, 2][i]] + (i > 3 ? 12 : 0)),
        at,
        len * 2,
        0.12,
      );
    if (th.back === "strum" && (i === 2 || i === 6))
      mid.forEach((m, j) =>
        this.voice("pluck", hz(m), at + j * 0.012, len, 0.1),
      );
    if (th.back === "pad" && i === 0)
      mid.forEach((m) =>
        this.tone1("sawtooth", hz(m - 12), at, len * 7.6, 0.05, 520, 0.35),
      );
    if (th.back === "pulse" && i % 2 === 0)
      mid.forEach((m) =>
        this.tone1("sawtooth", hz(m), at, len * 0.7, 0.07, 2200),
      );
    // Relance de batterie en fin de phrase.
    const hit =
      bar === 7 && i > 4 && th.drums !== "........" ? "t" : th.drums[i];
    if (hit === "k") this.slide("sine", 135, 46, at, 0.15, 0.34, this.tone);
    if (hit === "s") this.hiss(at, 0.13, 0.17, 1900, "bandpass", this.tone);
    if (hit === "h") this.hiss(at, 0.045, 0.07, 7500, "highpass", this.tone);
    if (hit === "t")
      this.slide("sine", 190 - i * 9, 82, at, 0.18, 0.24, this.tone);
    if (hit === "c") {
      this.tone1("sine", 2093, at, 0.3, 0.035, 9000);
      this.tone1("sine", 3140, at, 0.2, 0.022, 9000);
    }
  }
  private voice(
    v: Theme["voice"],
    f: number,
    at: number,
    len: number,
    g: number,
  ) {
    if (v === "marimba") {
      this.tone1("sine", f, at, 0.34, g, 9000);
      this.tone1("sine", f * 4, at, 0.07, g * 0.25, 9000);
    } else if (v === "flute") {
      this.tone1("sine", f, at, len * 0.95, g * 0.8, 9000, 0.05, 5.4);
      this.tone1("triangle", f * 2, at, len * 0.8, g * 0.08, 5000, 0.06);
    } else if (v === "bell") {
      this.tone1("sine", f, at, 1.1, g * 0.75, 9000);
      this.tone1("sine", f * 2.76, at, 0.5, g * 0.17, 9000);
    } else if (v === "celesta") {
      this.tone1("sine", f, at, 0.8, g * 0.7, 9000);
      this.tone1("sine", f * 3, at, 0.25, g * 0.16, 9000);
    } else if (v === "brass") {
      this.tone1("sawtooth", f, at, len * 0.9, g * 0.85, 3000, 0.015);
      this.tone1("square", f / 2, at, len * 0.8, g * 0.2, 1400, 0.02);
    } else this.tone1("triangle", f, at, Math.max(0.16, len * 0.7), g, 3200);
  }
  private tone1(
    type: OscillatorType,
    f: number,
    at: number,
    len: number,
    g: number,
    cut: number,
    attack = 0.006,
    vibrato = 0,
  ) {
    const ac = this.ac!,
      o = ac.createOscillator(),
      a = ac.createGain(),
      q = ac.createBiquadFilter();
    o.type = type;
    o.frequency.value = f;
    q.type = "lowpass";
    q.frequency.value = cut;
    if (vibrato) {
      const l = ac.createOscillator(),
        d = ac.createGain();
      l.frequency.value = vibrato;
      d.gain.value = f * 0.007;
      l.connect(d).connect(o.frequency);
      l.start(at);
      l.stop(at + len + 0.1);
    }
    a.gain.setValueAtTime(0.0001, at);
    a.gain.linearRampToValueAtTime(g, at + attack);
    const end = at + Math.max(attack + 0.03, len);
    a.gain.exponentialRampToValueAtTime(g * 0.04, end);
    a.gain.linearRampToValueAtTime(0, end + 0.025);
    o.connect(q).connect(a);
    a.connect(this.tone);
    a.connect(this.echo);
    o.start(at);
    o.stop(at + Math.max(attack + 0.03, len) + 0.03);
  }
  private slide(
    type: OscillatorType,
    from: number,
    to: number,
    at: number,
    len: number,
    g: number,
    out: AudioNode = this.fx,
  ) {
    const o = this.ac!.createOscillator(),
      a = this.ac!.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + len);
    a.gain.setValueAtTime(0.0001, at);
    a.gain.linearRampToValueAtTime(g, at + 0.008);
    a.gain.exponentialRampToValueAtTime(g * 0.06, at + len);
    a.gain.linearRampToValueAtTime(0, at + len + 0.02);
    o.connect(a).connect(out);
    o.start(at);
    o.stop(at + len + 0.02);
  }
  private hiss(
    at: number,
    len: number,
    g: number,
    cut: number,
    type: BiquadFilterType,
    out: AudioNode = this.fx,
    to = cut,
  ) {
    const s = this.ac!.createBufferSource(),
      q = this.ac!.createBiquadFilter(),
      a = this.ac!.createGain();
    s.buffer = this.noise;
    s.loop = true;
    q.type = type;
    q.frequency.setValueAtTime(cut, at);
    q.frequency.exponentialRampToValueAtTime(to, at + len);
    a.gain.setValueAtTime(g, at);
    a.gain.exponentialRampToValueAtTime(g * 0.06, at + len);
    a.gain.linearRampToValueAtTime(0, at + len + 0.02);
    s.connect(q).connect(a).connect(out);
    s.start(at, Math.random() * 0.8);
    s.stop(at + len + 0.02);
  }
  private chime(
    notes: number[],
    at: number,
    gap: number,
    g = 0.26,
    type: OscillatorType = "triangle",
  ) {
    notes.forEach((m, i) => {
      this.slide(type, hz(m), hz(m), at + i * gap, 0.26, g);
      this.slide("sine", hz(m + 12), hz(m + 12), at + i * gap, 0.16, g * 0.3);
    });
  }
  fxPlay(name: Fx) {
    if (!this.ac || !this.on) return;
    const at = this.ac.currentTime + 0.005,
      vary = 1 + (Math.random() - 0.5) * 0.09;
    switch (name) {
      case "jump":
        return this.slide("square", 260 * vary, 620 * vary, at, 0.15, 0.26);
      case "land":
        return this.hiss(at, 0.1, 0.9, 500, "lowpass");
      case "pick":
        this.slide("sine", 420 * vary, 980 * vary, at, 0.09, 0.4);
        return this.slide(
          "sine",
          1250 * vary,
          1500 * vary,
          at + 0.06,
          0.11,
          0.16,
        );
      case "coin":
        return this.chime([83, 88], at, 0.07, 0.17, "square");
      case "deliver":
        this.chime([72, 76, 79, 84], at, 0.075);
        return this.hiss(at + 0.28, 0.2, 0.1, 8000, "highpass");
      case "portal":
        this.hiss(at, 0.5, 0.22, 500, "bandpass", this.fx, 4200);
        return this.chime([64, 71, 76, 83], at, 0.06, 0.13, "sine");
      case "hurt":
        this.hiss(at, 0.14, 0.7, 900, "lowpass");
        return this.slide("sawtooth", 420, 120, at, 0.28, 0.4);
      case "shield":
        return this.chime([81, 88], at, 0.03, 0.22, "sine");
      case "stomp":
        this.slide("sine", 340 * vary, 85, at, 0.14, 0.6);
        return this.slide("square", 210, 520, at + 0.07, 0.11, 0.08);
      case "strike":
        this.hiss(at, 0.3, 0.38, 2600, "bandpass", this.fx, 300);
        return this.slide("sine", 190, 45, at, 0.32, 0.6);
      case "splash":
        this.hiss(at, 0.45, 0.42, 2400, "lowpass", this.fx, 400);
        return this.slide("sine", 300, 90, at, 0.2, 0.2);
      case "blast":
        this.hiss(at, 0.6, 0.65, 1500, "lowpass", this.fx, 90);
        return this.slide("sine", 120, 34, at, 0.5, 0.7);
      case "hit":
        this.hiss(at, 0.12, 0.45, 1600, "lowpass");
        this.slide("sine", 260, 55, at, 0.24, 0.75);
        return this.chime([76, 83], at + 0.05, 0.05, 0.14, "square");
      case "roar":
        this.slide("sawtooth", 150, 62, at, 0.62, 0.3);
        this.slide("sawtooth", 158, 58, at + 0.02, 0.6, 0.24);
        return this.hiss(at, 0.6, 0.3, 700, "bandpass", this.fx, 260);
      case "slam":
        this.slide("sine", 105, 30, at, 0.42, 0.85);
        return this.hiss(at, 0.24, 0.42, 520, "lowpass");
      case "shoot":
        return this.slide("square", 880 * vary, 240, at, 0.16, 0.28);
      case "ice":
        this.chime([91, 95, 98], at, 0.035, 0.1, "sine");
        return this.hiss(at, 0.16, 0.16, 6500, "highpass");
      case "fire":
        return this.hiss(at, 0.5, 1, 380, "bandpass", this.fx, 1500);
      case "dig":
        this.hiss(at, 0.35, 0.9, 240, "lowpass", this.fx, 700);
        return this.slide("sawtooth", 70, 105, at, 0.33, 0.35);
      case "event":
        return this.chime([69, 76], at, 0.12, 0.2);
      case "warn":
        return this.chime([64, 59, 52], at, 0.12, 0.14, "square");
      case "bonus":
        return this.chime([76, 80, 83, 88], at, 0.05, 0.2);
      case "win":
        return this.chime([67, 72, 76, 79, 76, 79, 84], at, 0.12, 0.3);
      case "lose":
        return this.chime([67, 64, 60, 55], at, 0.19, 0.26);
      case "go":
        return this.chime([67, 71, 74], at, 0.09, 0.22);
      default:
        return this.slide("triangle", 640, 760, at, 0.08, 0.35);
    }
  }
}
export type Fx =
  | "jump"
  | "land"
  | "pick"
  | "coin"
  | "deliver"
  | "portal"
  | "hurt"
  | "shield"
  | "stomp"
  | "strike"
  | "splash"
  | "blast"
  | "hit"
  | "roar"
  | "slam"
  | "shoot"
  | "ice"
  | "fire"
  | "dig"
  | "event"
  | "warn"
  | "bonus"
  | "win"
  | "lose"
  | "go"
  | "tap";
