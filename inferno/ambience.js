// Standalone Web Audio effects. Nothing is allocated or started until a user
// gesture enables sound. One shared stereo impulse supplies the early wall
// reflections and the diffuse, darker tail of the vault.
export function createAmbience(volume = .8) {
  let audio, output, reverb, noise, throat, bed;
  let enabled = false, hidden = false, theme = 'A', left = false;
  let timer, suspendTimer, lastStep = -1, lastStrike = -1, lastSeal = -1;
  let chamber = 0;
  const lastEffect = new Map();
  // Each space has a changing mix of draft, fire, stone resonance and high
  // detail. Keep the four continuous layers shared with the original rooms.
  // [step reflection, air filters in Hz, bed multipliers, accent probability]
  const rooms = [
    [.49, [113, 410, 1660, 2700], [1, 1, 1, 1], 0],         // Sun crypt
    [.74, [96, 295, 1210, 3500], [1.1, 1.2, .7, .55], .27], // Ash hall
    [1.1, [76, 220, 990, 1950], [.88, .53, .35, .31], .52], // Necropolis
    [.87, [98, 273, 614, 2070], [1.34, 1.26, 1.12, .45], .56],
    [.48, [99, 480, 1740, 3750], [1.47, 1.12, .79, .81], .35],
    [.93, [83, 181, 851, 2260], [1.11, .91, .66, .47], .37],
    [.58, [117, 293, 1155, 2410], [1.45, 1.4, 1.25, .78], .57],
    [1.04, [72, 325, 940, 2240], [1.23, .79, .94, .52], .34],
    [1.22, [77, 193, 607, 1710], [1.58, 1, .65, .76], .36],
    [.35, [107, 385, 1100, 3240], [.58, .53, .51, .42], .31],
    [.97, [91, 248, 603, 1990], [.62, .59, .57, .26], .49],
  ];
  const range = (lo, hi) => lo + Math.random() * (hi - lo);
  const active = () => enabled && !hidden && !!audio;

  function bus(destination, volume = 1) {
    const node = audio.createGain();
    node.gain.value = volume;
    node.connect(destination);
    return node;
  }

  function init() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    audio = new Audio({ latencyHint: 'interactive' });
    const limiter = audio.createDynamicsCompressor();
    limiter.threshold.value = -13;
    limiter.knee.value = 9;
    limiter.ratio.value = 5;
    limiter.attack.value = .004;
    limiter.release.value = .19;
    limiter.connect(audio.destination);
    output = bus(limiter, 0);

    const rate = audio.sampleRate;
    noise = audio.createBuffer(1, Math.ceil(rate * 6.93), rate);
    const white = noise.getChannelData(0);
    for (let i = 0; i < white.length; i++) white[i] = Math.random() * 2 - 1;
    const impulse = audio.createBuffer(2, Math.ceil(rate * 2.32), rate);
    for (let ear = 0; ear < 2; ear++) {
      const data = impulse.getChannelData(ear);
      let dull = 0;
      for (let i = Math.floor(rate * .034); i < data.length; i++) {
        const t = i / rate;
        dull += (.58 / (1 + 2 * t)) * (Math.random() * 2 - 1 - dull);
        data[i] = dull * Math.exp(-2.8 * t) * Math.min(1, (t - .034) * 25);
      }
      for (const t of [.018, .038, .061, .086, .133]) {
        data[Math.floor(rate * (t + range(0, .009)))] += .8 * Math.exp(-8 * t);
      }
    }
    reverb = audio.createConvolver();
    reverb.buffer = impulse;
    reverb.connect(output);
  }

  // All components of a single foley sound share its place in the room.
  function voice(pan, send, destination = output) {
    const node = audio.createStereoPanner?.() || audio.createGain();
    if (node.pan) node.pan.value = pan;
    node.connect(destination);
    node.connect(bus(reverb, send));
    return node;
  }

  function envelope(destination, t, length, gain, rise) {
    const a = bus(destination, 0);
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(gain, t + rise);
    a.gain.exponentialRampToValueAtTime(gain * .001, t + length);
    return a;
  }

  function resonator(v, t, hz, end, length, level, rise = .002) {
    const o = audio.createOscillator();
    o.frequency.setValueAtTime(hz, t);
    if (end !== hz) o.frequency.exponentialRampToValueAtTime(end, t + length * .55);
    o.connect(envelope(v, t, length, level, rise));
    o.start(t);
    o.stop(t + length);
  }

  function air(v, t, hz, end, q, length, level, rise = .003) {
    const source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(hz, t);
    filter.frequency.exponentialRampToValueAtTime(end, t + length * .73);
    filter.Q.value = q;
    source.connect(filter);
    filter.connect(envelope(v, t, length, level, rise));
    source.start(t, range(0, noise.duration - length), length);
  }

  function layer(group, hz, q, volume, pan, speed, sway) {
    const src = audio.createBufferSource(), band = audio.createBiquadFilter();
    src.buffer = noise;
    src.loop = true;
    src.playbackRate.value = range(.69, 1.09);
    band.type = 'bandpass';
    band.frequency.value = hz;
    band.Q.value = q;
    const amp = bus(voice(pan, .22, group.main), volume);
    src.connect(band);
    band.connect(amp);
    // Different swell periods and phases avoid audible repetition of the loop.
    const drift = audio.createOscillator();
    drift.frequency.value = speed;
    const pitch = audio.createGain(), breath = audio.createGain();
    pitch.gain.value = hz * sway;
    breath.gain.value = volume * .38;
    drift.connect(pitch).connect(band.frequency);
    drift.connect(breath).connect(amp.gain);
    src.start(0, range(0, noise.duration));
    drift.start();
    group.sources.push(src, drift);
  }

  function embers(t) {
    const v = voice(range(-.72, .72), .27, bed.main);
    const count = Math.floor(range(2, 7));
    for (let i = 0; i < count; i++) {
      const start = t + Math.random() ** 2 * .42;
      const hz = range(750, 4100);
      air(v, start, hz, hz * .48, 1.6, range(.018, .092), range(.058, .19), .0009);
      if (i === 0) air(v, start, 380, 160, .86, .13, .32);
    }
  }

  function drip(t) {
    const v = voice(range(-.85, .85), 1.35, bed.main);
    const hz = range(430, 1050);
    air(v, t, 3400, 990, 1, .084, .072);
    resonator(v, t + .008, hz, hz * 1.85, .11, .036);
    resonator(v, t + .017, hz * 2.6, hz * 3, .05, .011);
    if (Math.random() < .42) resonator(v, t + range(.12, .32), hz * .7, hz, .09, .019);
  }

  function chain(t, destination = bed.main) {
    const v = voice(range(-.72, .72), 1.45, destination);
    air(v, t, 450, 2150, 2.4, 1.2, .105, .22);
    for (let i = 0; i < 5; i++) {
      const at = t + .12 + i * range(.067, .13);
      const hz = range(840, 1260);
      air(v, at, 2700, 1330, 1.2, .043, .08);
      resonator(v, at, hz, hz * .985, .24, .011);
      resonator(v, at, hz * 2.39, hz * 2.37, .35, .008);
    }
  }

  // Inharmonic metal impact. A low strike, the head of the tool, then the
  // vibrating anvil. Varying their balance suggests distance without echoes.
  function iron(v, t, strength) {
    const hz = range(458, 522);
    air(v, t, 123, 62, .95, .41, strength * 1.32);
    air(v, t + .003, 4550, 1050, .7, .16, strength * .48);
    for (const ratio of [1, 1.72, 3.38, 5.72]) {
      resonator(v, t + .004, hz * ratio, hz * ratio * .997, 1.62 / Math.sqrt(ratio), strength * .071 / Math.sqrt(ratio));
    }
  }

  function ashDetail(t) {
    if (chamber === 3 && Math.random() < .64) return chain(t);
    if (chamber === 10 && Math.random() < .6) return drip(t);
    const pan = range(-.79, .79);
    const v = voice(pan, 1.12, bed.main);
    if (chamber === 4) {
      iron(v, t, .26);
      air(v, t + .12, 635, 2010, 1.1, 1.1, .057, .19);
    } else if (chamber === 6) {
      // Hot bubbles rupture at staggered positions in the lava.
      for (let i = 0; i < 4; i++) {
        const at = t + i * .22 + range(0, .2);
        const hz = range(67, 161);
        air(v, at, hz * 2, hz * .74, .79, .32, .46, .04);
        resonator(v, at + .012, hz, hz * 1.63, .18, .026);
        air(v, at + .043, 1800, 930, .68, .28, .051);
      }
    } else if (chamber === 2 || chamber === 7) {
      // A loose stone falls, bounces, and rolls out of earshot.
      for (let i = 0; i < 5; i++) {
        const at = t + 1.02 * (1 - .61 ** i);
        air(v, at, range(500, 960), 310, 1.17, .22, .28 * .76 ** i);
        air(v, at, range(1700, 3600), 780, 1.05, .08, .14 * .68 ** i);
      }
    } else if (chamber === 9) {
      const hz = range(1300, 1700);
      air(v, t, 1900, 725, 1.9, .17, .084);
      resonator(v, t, hz, hz, .61, .013);
      resonator(v, t + .09, hz * 1.56, hz * 1.55, .44, .007);
    } else {
      // Currents across the high galleries, or a deep pressure wave near
      // the throne. Frequency sweeps are continuous, not pitched sequences.
      const deep = chamber === 8 || chamber === 5;
      if (v.pan) {
        v.pan.setValueAtTime(pan, t);
        v.pan.linearRampToValueAtTime(-pan, t + 2.9);
      }
      air(v, t, deep ? 68 : 220, deep ? 136 : 670, 1.52, 3.44, deep ? .48 : .19, .75);
      air(v, t + .38, deep ? 245 : 880, deep ? 80 : 260, 4.9, 3.7, .15, 1.12);
    }
  }

  // A rough glottal pulse train. Alternating strong and weak closures,
  // breath and small cycle variations keep the throat from sounding pitched.
  // Cache just the excitation; the mouth and rate change with every call.
  function throatBuffer() {
    if (throat) return throat;
    const rate = 24000;
    throat = audio.createBuffer(1, rate * 3, rate);
    const samples = throat.getChannelData(0);
    let position = 0, strong = false;
    while (position < samples.length) {
      const period = Math.floor(rate / range(56, 71));
      const pressure = strong ? range(.8, 1) : range(.35, .72);
      const shut = range(.21, .38);
      for (let j = 0; j < period && position < samples.length; j++) {
        const phase = j / period;
        const fold = phase < shut ? (phase / shut) ** 2 : Math.max(0, 1 - (phase - shut) * 23);
        samples[position++] = pressure * (.68 * fold + (.09 + .23 * fold) * (2 * Math.random() - 1));
      }
      strong = !strong;
    }
    return throat;
  }

  function growl(v, t, dying) {
    const src = audio.createBufferSource();
    src.buffer = throatBuffer();
    const length = dying ? .53 : 1.69;
    const pitch = range(.89, 1.09);
    src.playbackRate.setValueAtTime((dying ? 1.92 : .74) * pitch, t);
    src.playbackRate.linearRampToValueAtTime((dying ? 1.28 : 1.48) * pitch, t + length * .22);
    src.playbackRate.exponentialRampToValueAtTime(.52 * pitch, t + length);
    const mouth = bus(v, 0);
    const peak = dying ? .52 : .92;
    mouth.gain.setValueAtTime(0, t);
    mouth.gain.linearRampToValueAtTime(peak, t + (dying ? .023 : .19));
    mouth.gain.linearRampToValueAtTime(peak * .66, t + length * .56);
    mouth.gain.exponentialRampToValueAtTime(.0001, t + length);
    for (const [hz, q, level] of [[155, 1.2, 1.28], [418, 3.1, 1.08], [1020, 4.2, .64]]) {
      const formant = audio.createBiquadFilter();
      formant.type = 'bandpass';
      formant.Q.value = q;
      formant.frequency.setValueAtTime(hz * pitch * (dying ? 1.65 : .76), t);
      formant.frequency.linearRampToValueAtTime(hz * 1.23, t + length * .26);
      formant.frequency.exponentialRampToValueAtTime(hz * .57, t + length * .9);
      src.connect(formant).connect(bus(mouth, level));
    }
    src.start(t, range(0, .32));
    src.stop(t + length);
    air(v, t, dying ? 880 : 290, 95, .85, length, dying ? .41 : .91, length * .14);
  }

  const effects = new Set(['gate', 'chain', 'forge', 'treasure', 'ritual', 'victory',
    'roar', 'eruption', 'hurt', 'kill', 'dash', 'secret']);
  function effect(type) {
    if (!active() || !effects.has(type)) return;
    const t = audio.currentTime + .012;
    const cooldown = type === 'roar' || type === 'secret' ? 1.5 : .45;
    if (t - (lastEffect.get(type) ?? -2) < cooldown) return;
    lastEffect.set(type, t);
    if (type === 'chain') return chain(t, output);
    const v = voice(range(-.16, .16), type === 'hurt' || type === 'dash' ? .34 : .81);
    if (type === 'roar') {
      growl(v, t, false);
      air(v, t + .04, 93, 46, .63, 2.16, 1.31, .21);
      air(v, t + .17, 1930, 397, 1.4, 1.52, .23, .14);
      air(v, t + .59, 541, 116, 2.5, 1.19, .63, .12);
    } else if (type === 'eruption') {
      // Pressure releases, then the molten spray scatters to both sides.
      air(v, t, 105, 52, .62, 1.38, 1.82, .027);
      resonator(v, t, 128, 43, .69, .105, .01);
      air(v, t + .024, 1740, 210, .71, 1.18, .57, .05);
      for (const side of [-1, 1]) {
        const spray = voice(.65 * side, .65);
        air(spray, t + .09, 3010, 720, .8, 1.46, .13, .14);
        for (let i = 0; i < 4; i++) {
          const at = t + .07 + Math.random() ** 2 * .75;
          air(spray, at, range(650, 3400), 240, 1.4, range(.062, .22), .27);
        }
      }
    } else if (type === 'hurt') {
      // A close body hit followed by two displaced armour plates.
      air(v, t, 218, 68, .71, .43, 1.64);
      resonator(v, t, 133, 59, .27, .106);
      for (const delay of [0, range(.042, .078)]) {
        const hz = range(570, 820);
        const strength = delay ? .48 : 1;
        air(v, t + delay, 3210, 650, .92, .16, .39 * strength);
        resonator(v, t + delay, hz, hz * .96, .28, .043 * strength);
        resonator(v, t + delay, hz * 2.44, hz * 2.42, .18, .026 * strength);
      }
    } else if (type === 'kill') {
      growl(v, t + .017, true);
      air(v, t, 1740, 310, .94, .19, .66);
      air(v, t + .18, 160, 62, .64, .56, 1.16);
      air(v, t + .24, 790, 265, .91, .36, .45);
    } else if (type === 'dash') {
      const side = Math.random() < .5 ? -.63 : .63;
      if (v.pan) {
        v.pan.setValueAtTime(side, t);
        v.pan.linearRampToValueAtTime(-side, t + .23);
      }
      air(v, t, 165, 1220, 1.24, .28, .83, .069);
      air(v, t + .047, 1620, 183, .93, .36, .38, .073);
      air(v, t + .16, 550, 288, 1.22, .19, .4);
    } else if (type === 'secret') {
      // A whisper converges behind the stone before a long, hollow exhale.
      for (const side of [-1, 1]) {
        const whisper = voice(.87 * side, 1.27);
        if (whisper.pan) {
          whisper.pan.setValueAtTime(.87 * side, t);
          whisper.pan.linearRampToValueAtTime(0, t + .49);
        }
        air(whisper, t, range(2260, 3140), 460, 2.2, 1.22, .16, .47);
        air(whisper, t + .47, range(628, 705), 226, 13, 2.32, .31, .18);
      }
      air(v, t + .46, 1170, 390, 1.4, .16, .46);
      air(v, t + .49, 132, 59, .84, 1.52, 1.03, .044);
    } else if (type === 'gate') {
      // Latch, groaning movement, stone clunk.
      air(v, t, 1960, 390, .93, .21, .58);
      air(v, t + .04, 420, 82, .73, 1.48, 1.05, .34);
      air(v, t + .05, 255, 132, 7, 1.11, .54, .26);
      for (let i = 0; i < 6; i++) air(v, t + .08 + i * .087, 572, 250, 1.1, .13, .23);
      air(v, t + .65, 184, 57, .93, .63, 1.68);
    } else if (type === 'forge') {
      iron(v, t, .95);
      air(v, t + .1, 900, 3560, .71, 1.82, .13, .21);
      air(v, t + .18, 184, 66, 1.06, 1.24, .68, .16);
    } else if (type === 'treasure') {
      air(v, t, 550, 139, .75, .45, .88);
      air(v, t + .06, 503, 820, 8.5, .56, .28, .065);
      for (let i = 0; i < 9; i++) {
        const at = t + .14 + Math.random() ** 2 * .66;
        const hz = range(1410, 2900);
        air(v, at, hz, hz * .42, 1.13, .07, .14);
        resonator(v, at, hz, hz * .983, range(.2, .53), .026);
      }
    } else {
      const surge = type === 'victory';
      const strike = t + (surge ? .46 : .26);
      // A side-to-side rush breaks into a great impact and bright fragments.
      for (const side of [-1, 1]) {
        const gust = voice(.86 * side, 1.03);
        if (gust.pan) {
          gust.pan.setValueAtTime(.86 * side, t);
          gust.pan.linearRampToValueAtTime(0, strike);
          gust.pan.linearRampToValueAtTime(-.85 * side, strike + .73);
        }
        air(gust, t, range(124, 214), 1460, 1.7, 1.26, .36, strike - t);
        air(gust, strike + .04, 2760, 970, .82, surge ? 2.82 : 1.72, .092, .093);
      }
      air(v, strike, 190, 55, .69, surge ? 2.62 : 1.32, surge ? 1.74 : .99);
      resonator(v, strike, 142, 51, surge ? 1.65 : 1.08, surge ? .129 : .092, .023);
      if (surge) iron(v, strike, .59);
    }
  }

  function nextDetail() {
    if (!bed || !active()) return;
    const t = audio.currentTime + .04;
    let delay;
    if (theme === 'A') {
      if (Math.random() < rooms[chamber][3]) {
        ashDetail(t);
        delay = range(1710, 3100);
      } else {
        embers(t);
        delay = [2, 3, 9, 10].includes(chamber) ? range(2100, 3850) : range(350, 1200);
      }
    } else if (theme === 'B') {
      if (Math.random() < .25) chain(t);
      else drip(t);
      delay = range(1250, 3500);
    } else {
      const v = voice(range(-.9, .9), .68, bed.main);
      air(v, t, range(90, 200), range(220, 590), 1.6, 5.3, .32, 1.7);
      air(v, t + .7, 690, 185, 5.8, 4.8, .19, 1.15);
      delay = range(3200, 5400);
    }
    timer = setTimeout(nextDetail, delay);
  }

  function stopBed() {
    clearTimeout(timer);
    if (!bed) return;
    const t = audio.currentTime;
    bed.main.gain.setTargetAtTime(0, t, .10);
    for (const src of bed.sources) src.stop(t + .55);
    bed = null;
  }

  function startBed() {
    if (!active() || bed) return;
    bed = { main: bus(output, 0), sources: [] };
    bed.main.gain.setTargetAtTime(1, audio.currentTime, .19);
    const layers = theme === 'A' ? [
      [113, .91, .31, -.25, .093, .26], [410, 1.1, .13, .54, .17, .32],
      [1660, 1.7, .042, -.47, .23, .29], [2700, 1.5, .032, .38, .31, .26],
    ] : theme === 'B' ? [
      [84, 1.4, .38, .17, .062, .18], [360, 3.9, .19, -.67, .098, .26],
      [688, 2.3, .065, .72, .072, .33], [2340, .8, .012, -.15, .14, .41],
    ] : [
      [83, .92, .34, -.15, .064, .4], [244, 1.5, .2, -.8, .115, .53],
      [375, 1.9, .16, .84, .09, .56], [1470, 1.3, .036, .15, .071, .49],
    ];
    if (theme === 'A') {
      for (let i = 0; i < layers.length; i++) {
        layers[i][0] = rooms[chamber][1][i];
        layers[i][2] *= rooms[chamber][2][i];
      }
    }
    for (const args of layers) layer(bed, ...args);
    nextDetail();
  }

  function update() {
    clearTimeout(suspendTimer);
    if (!audio) return;
    if (active()) {
      audio.resume().catch(() => {});
      output.gain.setTargetAtTime(volume, audio.currentTime, .035);
      startBed();
    } else {
      output.gain.setTargetAtTime(0, audio.currentTime, .012);
      stopBed();
      suspendTimer = setTimeout(() => {
        if (!active()) audio.suspend().catch(() => {});
      }, 600);
    }
  }

  return {
    effect,
    depth(i) {
      if (!Number.isInteger(i) || !rooms[i] || chamber === i) return;
      chamber = i;
      if (theme === 'A') { stopBed(); startBed(); }
    },
    enable(on) {
      enabled = !!on;
      if (!audio && enabled) init();
      update();
    },
    pause(isHidden) {
      if (hidden === !!isHidden) return;
      hidden = !!isHidden;
      update();
    },
    scene(next) {
      if (next === theme || !['A', 'B', 'C'].includes(next)) return;
      theme = next;
      stopBed();
      startBed();
    },
    step() {
      if (!active()) return;
      const t = audio.currentTime;
      if (t - lastStep < .11) return;
      lastStep = t;
      left = !left;
      const v = voice(left ? -.08 : .08, theme === 'A' ? rooms[chamber][0] : theme === 'B' ? .85 : .49);
      const weight = range(.75, 1.1);
      air(v, t, 235, 86, .77, .22, 1.14 * weight);
      air(v, t + .006, 1820, 500, .95, .12, .24 * weight);
      air(v, t + range(.055, .081), 560, 300, 1.41, .14, .35 * weight);
      if (theme === 'B') air(v, t + .035, 3600, 760, .84, .19, .096, .026);
      if (theme === 'A' && (chamber === 3 || chamber === 4)) {
        const metal = range(315, 367);
        resonator(v, t + .009, metal, metal * .99, .22, .025);
        resonator(v, t + .012, metal * 2.65, metal * 2.63, .14, .012);
      }
    },
    strike() {
      if (!active()) return;
      const t = audio.currentTime;
      if (t - lastStrike < .20) return;
      lastStrike = t;
      const v = voice(-.28, .55);
      if (v.pan) v.pan.linearRampToValueAtTime(.35, t + .28);
      air(v, t, 158, 1700, 1.7, .39, .99, .135);
      air(v, t + .088, 2760, 322, 1.2, .36, .42, .075);
      resonator(v, t + .12, 1780, 1490, .39, .028, .014);
    },
    chime() {
      if (!active()) return;
      const t = audio.currentTime;
      if (t - lastSeal < .40) return;
      lastSeal = t;
      const v = voice(.08, 1.09);
      air(v, t, 195, 58, .92, 1.15, 1.23, .055);
      air(v, t + .03, 1050, 5300, 1.92, 1.51, .14, .26);
      // Inharmonic metal transients share one onset, like a resonating seal.
      const root = theme === 'A' ? 413 : theme === 'B' ? 587 : 488;
      for (const [ratio, duration, volume] of [[1, 1.9, .064], [1.45, 2.18, .041], [2.73, 1.44, .023], [4.17, .95, .015]]) {
        resonator(v, t + .075, root * ratio, root * ratio * .996, duration, volume, .012);
      }
    },
  };
}
