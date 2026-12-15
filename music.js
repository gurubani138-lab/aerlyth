// Original score for the wind isles. Notes use MIDI pitch numbers.
// Each measure pairs a bass, three upper voices, and a freely timed melody.
// The first line of the flute answers the three pitch classes of the tower bells.
const field = [
  [[38,57,64,66], []],
  [[45,57,61,64], [[4,69,1],[5,73,1]]],
  [[47,57,62,66], [[0,76,2.6],[3,73,1],[4,69,1.8]]],
  [[43,57,59,62], [[0,71,3.7],[4,69,1]]],
  [[38,54,61,64], [[0,66,2],[2,69,1],[3,74,2.7]]],
  [[42,57,61,64], [[0,73,2.5],[3,69,1.8]]],
  [[43,54,59,62], [[1,66,1],[2,69,1],[3,71,2.4]]],
  [[45,55,62,64], [[0,69,3.9]]],
  [[47,57,62,66], []],
  [[42,52,57,61], [[4,66,1],[5,69,1]]],
  [[43,59,62,69], [[0,74,2.2],[2.5,76,.5],[3,78,2.8]]],
  [[38,57,64,66], [[0,76,1.6],[2,74,1],[3,69,2.4]]],
  [[40,55,62,66], [[0,71,2],[2,74,1],[3,78,2],[5,76,1]]],
  [[42,57,61,64], [[0,73,3.9],[4,69,1],[5,73,1]]],
  [[43,54,59,62], [[0,74,2.9],[3,71,1],[4,69,1.9]]],
  [[45,57,62,64], [[0,66,2.2],[3,64,2.6]]]
];
const battle = [
  [[35,54,59,62], [[0,71,1.4],[3,78,1.2],[6,76,1.8]]],
  [[35,54,57,61], [[0,73,2],[2,69,3]]],
  [[31,50,59,62], [[2,67,1],[3,71,2.5],[6,76,1.8]]],
  [[33,52,57,61], [[0,73,3],[4,69,2],[7,66,.75]]],
  [[35,50,57,62], [[0,71,2],[2,74,1],[3,78,2],[6,81,2]]],
  [[38,54,57,61], [[0,78,3.2],[4,76,2],[6,74,1.8]]],
  [[40,55,59,62], [[0,71,2],[3,67,1],[4,71,2],[6,74,1]]],
  [[30,54,58,61], [[0,73,4],[4,70,1],[5,73,1],[6,78,1.5]]]
];
const end = [
  [[38,57,62,66], [[0,74,2.5],[3,76,1],[4,78,1.8]]],
  [[45,57,61,64], [[0,81,3.7],[4,76,1.6]]],
  [[47,57,62,66], [[0,78,1.9],[2,76,1],[3,74,2.7]]],
  [[43,54,59,62], [[0,71,4]]],
  [[40,55,62,66], [[0,74,1],[1,76,2],[3,78,2.7]]],
  [[45,57,61,64], [[0,76,2.8],[3,73,1],[4,69,1.8]]],
  [[38,54,57,64], [[0,74,4.5]]],
  [[38,57,64,66], []]
];
const scores = { field, battle, end };
const hz = midi => 440 * 2 ** ((midi - 69) / 12);
const random = (a, b) => a + Math.random() * (b - a);
const clamp = value => Math.min(1, Math.max(0, +value || 0));
const floor = 0.00001;

export function makeSound() {
  let ctx, main, music, fx, wind, noise, impulse, strings, air, harpSample;
  let phase = 'field', beat = 0, next = 0, paused = false, timer = 0;
  let musicLevel = .67, effectsLevel = .82, lastStep = -10, birdAt = 0;
  const gain = (to, amount = 1) => {
    const g = ctx.createGain();
    g.gain.value = amount;
    g.connect(to);
    return g;
  };
  function fade(g, value, t = .06) {
    if (!g || !ctx) return;
    g.gain.cancelScheduledValues(ctx.currentTime);
    g.gain.setTargetAtTime(value, ctx.currentTime, t);
  }
  function mix() {
    fade(music, musicLevel);
    fade(fx, effectsLevel);
    fade(wind, phase === 'battle' ? .065 : .118, .65);
    fade(main, paused ? 0 : .92, .025);
  }
  function spread(to, pan) {
    if (!pan || !ctx.createStereoPanner) return to;
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(to);
    return p;
  }
  function envelope(to, t, volume, attack, sustain, tail, pan) {
    const g = gain(spread(to, pan), 0);
    const peak = t + Math.max(.002, attack);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, peak);
    g.gain.linearRampToValueAtTime(volume * .83, peak + sustain);
    g.gain.exponentialRampToValueAtTime(floor, peak + sustain + tail);
    return g;
  }
  function tone(to, t, wave, f, endFrequency, vol, rise, hold, tail, pan = 0) {
    const source = ctx.createOscillator();
    if (typeof wave === 'string') source.type = wave;
    else source.setPeriodicWave(wave);
    source.frequency.setValueAtTime(f, t);
    if (endFrequency !== f) {
      source.frequency.exponentialRampToValueAtTime(endFrequency, t + rise + hold + tail * .52);
    }
    source.connect(envelope(to, t, vol, rise, hold, tail, pan));
    source.start(t);
    source.stop(t + rise + hold + tail + .015);
    return source;
  }
  function hiss(to, t, from, until, vol, rise, tail, pan = 0, q = .75) {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    source.buffer = noise;
    source.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(until, t + rise + tail * .54);
    source.connect(filter);
    filter.connect(envelope(to, t, vol, rise, .003, tail, pan));
    source.start(t, random(0, noise.duration));
    source.stop(t + rise + tail + .02);
  }
  function harmonic(partials) {
    const im = Float32Array.from([0, ...partials]);
    return ctx.createPeriodicWave(new Float32Array(im.length), im);
  }

  // Render a pair of slightly unequal strings once. Each partial has its own
  // inharmonicity, damping time and node at the virtual pick location.
  function renderHarp() {
    const rate = 24000, b = ctx.createBuffer(1, rate * 3.6, rate);
    const out = b.getChannelData(0);
    for (let h = 1; h <= 11; h++) {
      const angle = Math.PI * 2 * hz(62) * h * (1 + .000067 * h * h) / rate;
      const damping = Math.exp(-(1.7 + .58 * h + .085 * h * h) / rate);
      const pickup = .78 * Math.sin(h * 1.16) / Math.pow(h, 1.35);
      // Damped resonator recurrence keeps setup work small on mobile.
      for (const ratio of [1, 1.0018]) {
        const step = 2 * Math.cos(angle * ratio);
        let x = Math.sin(angle * ratio), y = 0, a = pickup * .52;
        for (let i = 0; i < out.length && Math.abs(a) > .00001; i++) {
          out[i] += x * a;
          const z = step * x - y;
          y = x; x = z; a *= damping;
        }
      }
    }
    for (let i = 0; i < 120; i++) out[i] *= i / 120;
    return b;
  }
  function pluck(to, t, note, vol, pan = 0, len = 1.9) {
    const source = ctx.createBufferSource();
    source.buffer = harpSample;
    source.playbackRate.value = 2 ** ((note - 62) / 12);
    source.connect(envelope(to, t, vol, .004, len * .56, len * .44, pan));
    source.start(t);
    source.stop(t + len + .03);
  }
  function resonant(to, t, note, vol, length, pan) {
    const f = hz(note);
    for (const [ratio, relative, decay] of [
      [1, 1, 1],[2.003,.35,.62],[2.71,.105,.46],[3.994,.16,.4],[5.43,.05,.19],[7.98,.055,.14]
    ]) {
      tone(to, t, 'sine', f * ratio, f * ratio, vol * relative, .008, .02, length * decay, pan);
    }
    tone(to, t, 'sine', f * 1.0043, f * 1.004, vol * .26, .08, .015, length * .89, -pan);
  }
  function bow(t, note, len, vol, pan, staccato) {
    const f = hz(note);
    for (const side of [-1, 1]) {
      const v = f * (1 + side * .0029);
      tone(music, t + random(.001,.018), strings, v * .997, v * 1.002, vol * .58,
        staccato ? .028 : len * .27, staccato ? len * .4 : len * .58,
        staccato ? .46 : len * 1.05, pan + side * .23);
    }
  }
  function flute(t, note, len, vol) {
    const f = hz(note), rise = Math.min(len * .28, .125);
    const n = tone(music, t, air, f * .986, f, vol, rise, len * .69, .64, .13);
    n.frequency.cancelScheduledValues(t);
    n.frequency.setValueAtTime(f * .981, t);
    n.frequency.exponentialRampToValueAtTime(f, t + rise * .92);
    for (let i = .16; i < len + .45; i += .097) {
      const vib = .0031 * Math.sin((i - .105) * 32) * Math.min(1, i * 2.2);
      n.frequency.linearRampToValueAtTime(f * (1 + vib), t + i);
    }
    hiss(music, t, 2100, 1300, vol * .32, rise, len + .32, .16, 1.45);
  }
  function drum(t, accent) {
    const f = accent ? 62 : 91, vol = accent ? .18 : .089;
    const s = tone(music,t,'sine',f*2.05,f,vol,.005,.008,accent ? 1.3 : .75);
    s.frequency.cancelScheduledValues(t);
    s.frequency.setValueAtTime(f*2.05,t);
    s.frequency.exponentialRampToValueAtTime(f,t+.095);
    s.frequency.exponentialRampToValueAtTime(f*.9,t+.28);
    hiss(music,t,1100,120,vol*.95,.002,.33,.09);
    hiss(music,t+.019,390,170,vol*.7,.004,.58,-.22);
  }
  function chirp(t) {
    const pan = random(-.86,.86), f = random(1800,2700);
    for (let i = 0; i < 3; i++) {
      const freq = f * random(.86,1.12);
      const o = tone(fx, t, 'sine', freq, freq * .84, random(.006,.012), .032, .018, .185, pan);
      o.frequency.cancelScheduledValues(t);
      o.frequency.setValueAtTime(freq,t);
      o.frequency.exponentialRampToValueAtTime(freq * 1.32, t + .052);
      o.frequency.exponentialRampToValueAtTime(freq * .81, t + .134);
      t += random(.125,.27);
    }
  }

  // Schedule one eighth at a time. The horizon is intentionally short so
  // switching to combat never leaves a whole bar of calm music queued.
  function tick() {
    if (!ctx || paused || ctx.state !== 'running') return;
    if (next < ctx.currentTime) next = ctx.currentTime + .03;
    while (next < ctx.currentTime + .32) {
      const fight = phase === 'battle', coda = phase === 'end';
      const pulse = fight ? .243 : coda ? .361 : .325;
      const meter = fight ? 8 : 6, score = scores[phase];
      const measure = Math.floor(beat / meter), i = measure % score.length;
      const cycle = Math.floor(measure / score.length), j = beat % meter;
      const [notes, melody] = score[i];
      const t = next + random(0,.012), span = meter * pulse;
      if (musicLevel > .001) {
        if (!j) {
          notes.forEach((p,idx) => bow(t,p,span,idx ? .037 : .066,[-.05,-.36,.29,.08][idx],fight));
          pluck(music,t,notes[0]+12,.094,-.18,2.8);
        }
        if (fight) {
          if ([0,3,6].includes(j)) drum(t,!j);
          if (j === 4 || (i === 7 && j === 7)) hiss(music,t,4100,1100,.069,.005,.32,.4);
          if (j === 3 || j === 6) {
            bow(t,notes[0]+12,pulse*1.5,.082,-.22,true);
            bow(t,notes[1],pulse*1.3,.056,.18,true);
          }
          pluck(music,t,notes[[1,2,3,1,3,2,1,3][j]],j === 3 ? .13 : .079,j%2 ? -.34 : .3,.48);
        } else {
          const pattern = (cycle+i)%3 === 0 ? [1,2,3,0,2,3] : [1,3,0,2,3,0];
          if (pattern[j]) pluck(music,t,notes[pattern[j]] + (j>3 ? 12 : 0),
            random(.07,.115), j%2 ? -.34 : .3);
          if (j === 3 && i%4 === 0) {
            resonant(music,t,notes[3]+12,.028,3.5,-.44);
          }
          if (j === 5 && i%4 === 3) {
            pluck(music,t,notes[2]+12,.06,.18);
            pluck(music,t+pulse*.56,notes[3]+12,.058,.31);
          }
        }
        for (const [start, pitch, length] of melody) {
          if (Math.floor(start) !== j) continue;
          const on = t + (start - j) * pulse;
          if (!fight && (cycle % 3 === 1 || (coda && cycle%2))) {
            pluck(music,on,pitch,.121,-.19);
            if (length >= 2.5) pluck(music,on+pulse*.12,pitch-12,.074,.21);
          } else if (fight || cycle % 3 !== 2 || i >= score.length / 2) {
            flute(on,pitch,length * pulse,random(.064,.092));
          }
        }
      }
      if (next >= birdAt && !fight) {
        chirp(t);
        birdAt = next + random(11,26);
      }
      next += pulse;
      beat++;
    }
  }
  function init() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio({latencyHint:'interactive'});
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -11;
    compressor.knee.value = 12;
    compressor.ratio.value = 4;
    compressor.attack.value = .005;
    compressor.release.value = .25;
    compressor.connect(ctx.destination);
    main = gain(compressor,0);
    music = gain(main,musicLevel);
    fx = gain(main,effectsLevel);
    const rate = ctx.sampleRate;
    noise = ctx.createBuffer(1, Math.round(rate * 3.77), rate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = random(-1,1);

    // Diffuse stereo room with pre-delay and a progressively darker tail.
    impulse = ctx.createBuffer(2, Math.round(rate * 2.92), rate);
    for (let ch = 0; ch < 2; ch++) {
      const ir = impulse.getChannelData(ch);
      let low = 0;
      for (let i = Math.floor(rate * .041); i < ir.length; i++) {
        const p = i / ir.length;
        low += (random(-1,1)-low) * (.41 - .37*p);
        ir[i] = low * (1-p)**3;
      }
    }
    const hall = ctx.createConvolver();
    hall.buffer = impulse;
    music.connect(gain(hall,.39));
    fx.connect(gain(hall,.24));
    hall.connect(main);

    strings = harmonic([1,.44,.29,.14,.17,.09,.105,.031,.047,.054,.049,.021,.028,.017,.012,.015]);
    air = harmonic([1,.125,.094,.035,.016,.025,.009]);
    harpSample = renderHarp();
    wind = gain(fx,0);
    for (const [pan, freq, period] of [[-.55,330,.082],[.55,460,.115]]) {
      const breeze = ctx.createBufferSource(), f = ctx.createBiquadFilter();
      const lfo = ctx.createOscillator(), amount = gain(f.frequency, freq * .49);
      breeze.buffer = noise; breeze.loop = true;
      f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .78;
      lfo.frequency.value = period;
      lfo.connect(amount); lfo.start();
      breeze.connect(f); f.connect(spread(wind,pan)); breeze.start(0,random(0,3));
    }
    birdAt = ctx.currentTime + 4.3;
    mix();
  }
  function start() {
    try {
      if (!ctx) init();
      if (!ctx || paused) return;
      if (ctx.state !== 'running') ctx.resume()?.catch(() => {});
      if (!timer) timer = setInterval(tick, 95);
      tick();
    } catch {
      // Silent play is available if the browser cannot allocate an audio context.
      if (timer) clearInterval(timer);
      timer = 0;
      try { ctx?.close()?.catch(() => {}); } catch {}
      ctx = null;
    }
  }
  function setScene(name) {
    if (phase === name || !Object.hasOwn(scores,name)) return;
    phase = name;
    beat = 0;
    if (ctx) {
      next = ctx.currentTime + (name === 'end' ? .82 : .12);
      fade(wind, phase === 'battle' ? .065 : .118, .65);
    }
  }
  function pause(on) {
    if (!!on === paused) return;
    paused = !!on;
    if (!ctx) return;
    mix();
    if (paused) {
      clearInterval(timer);
      timer = 0;
    } else {
      next = ctx.currentTime + .025;
      start();
    }
  }
  function play(event,n=0) {
    if (!ctx || paused || effectsLevel <= 0 || ctx.state === 'closed') return;
    const t = ctx.currentTime + .008;
    const swipe = (from,to,vol,up,down,pan=0) => hiss(fx,t,from,to,vol,up,down,pan);
    const body = (f,end,vol,tail) => tone(fx,t,'sine',f,end,vol,.004,.003,tail);
    const roll = (notes,interval,vol) => notes.forEach((p,i) =>
      pluck(fx,t+i*interval,p,vol*(1-i*.055),i%2 ? .19 : -.19));
    switch (event) {
      case 'ui':
        pluck(fx,t,81,.14); pluck(fx,t+.038,88,.077);
        break;
      case 'step': {
        if (t - lastStep < .105) return;
        lastStep = t;
        const f = random(140,215);
        swipe(random(1400,2300),460,.096,.007,.164,random(-.17,.17));
        hiss(fx,t+.024,3600,2300,.035,.015,.17);
        body(f,f*.53,.041,.173);
        break;
      }
      case 'jump':
        swipe(280,1800,.22,.044,.42); body(125,66,.105,.27);
        pluck(fx,t+.032,69,.074,-.11); break;
      case 'glide':
        swipe(300,2450,.25,.076,.66,-.35);
        hiss(fx,t+.066,2300,470,.27,.05,.95,.37);
        roll([62,69,76],.055,.127);
        break;
      case 'gust':
        swipe(170,1550,.28,.25,1.44,-.25);
        hiss(fx,t+.21,410,2600,.152,.17,.93,.39);
        tone(fx,t,air,156,637,.052,.26,.053,1.21);
        break;
      case 'dodge':
        swipe(1250,225,.35,.023,.38,.2); body(218,68,.074,.25);
        break;
      case 'swing': {
        const p = random(.82,1.22);
        swipe(460*p,3000*p,.29,.068,.25,-.25);
        hiss(fx,t+.057,1810*p,340,.29,.035,.24,.38);
        tone(fx,t,'triangle',635*p,164*p,.049,.042,0,.19);
        break;
      }
      case 'hit':
        body(160,47,.223,.4); swipe(2550,260,.39,.005,.33);
        tone(fx,t,'triangle',random(770,804),349,.075,.002,.002,.19);
        hiss(fx,t+.039,3800,1170,.185,.005,.34,.24);
        break;
      case 'hurt':
        body(137,35,.24,.62); swipe(860,160,.435,.008,.48);
        tone(fx,t,strings,224,89,.102,.009,.018,.42);
        break;
      case 'foe':
        tone(fx,t,strings,210,59,.149,.04,.032,.73,-.13);
        tone(fx,t+.05,air,584,240,.074,.061,.008,.61,.18);
        swipe(1800,211,.218,.071,.58);
        break;
      case 'pickup':
        roll([81,88],.072,.185); resonant(fx,t+.08,88,.049,.86,.2);
        break;
      case 'bell': {
        const pitch = [62,66,69][Math.min(2,Math.max(0,n|0))];
        resonant(fx,t,pitch,.235,6.1,.15);
        resonant(fx,t+.096,pitch-12,.109,5.7,-.13);
        roll([pitch,pitch+7,pitch+12,pitch+19],.123,.134);
        break;
      }
      case 'wrong':
        pluck(fx,t,57,.18); pluck(fx,t+.145,52,.185);
        break;
      case 'gate':
        swipe(179,1390,.25,.7,2);
        tone(fx,t,strings,55,73.42,.126,.7,.4,2.1);
        roll([50,57,62,66,69,76,81],.152,.164);
        resonant(fx,t+.86,74,.136,4,.21);
        break;
      case 'win':
        roll([50,57,62,64,66,69,74,78,81,86],.116,.198);
        [50,57,66,74].forEach((p,i) => resonant(fx,t+1.06+i*.046,p,.096,5.2,i*.16-.24));
        break;
      case 'fall':
        swipe(1250,106,.28,.12,1.08);
        tone(fx,t,air,485,95,.079,.038,.1,1.06);
        break;
      case 'heal':
        roll([66,69,74,81],.108,.164); resonant(fx,t+.32,78,.07,2.1,-.2);
        break;
      case 'equip':
        swipe(2460,900,.163,.01,.26); roll([62,69,78],.068,.158);
        break;
    }
  }
  return {
    start, play, pause, setScene,
    setMusic(value) { musicLevel = clamp(value); fade(music,musicLevel); },
    setSfx(value) { effectsLevel = clamp(value); fade(fx,effectsLevel); }
  };
}
