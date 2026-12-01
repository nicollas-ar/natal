// Música gerada pelo navegador (Web Audio), sem arquivos de áudio: "Noite Feliz", "Jingle Bells" e
// "We Wish You a Merry Christmas" (domínio público) em timbre suave de caixinha de música,
// com acompanhamento delicado e um pouco de eco.
(() => {
  const btn = document.getElementById('musicBtn');
  const SONG_GAP = 2.5;              // segundos de silêncio entre uma música e outra

  const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const freq = (name) => {
    const [, letter, sharp, octave] = /^([A-G])(#?)(\d)$/.exec(name);
    return 440 * Math.pow(2, (SEMITONES[letter] + (sharp ? 1 : 0) + (Number(octave) + 1) * 12 - 69) / 12);
  };

  const CHORDS = {
    C: ['C3', 'E3', 'G3'],
    G: ['B2', 'D3', 'G3'],
    F: ['A2', 'C3', 'F3'],
    D: ['A2', 'D3', 'F#3'],
    A: ['A2', 'C#3', 'E3'],
    B: ['B2', 'D#3', 'F#3'],
    Em: ['B2', 'E3', 'G3'],
  };

  // Cada música: unit = duração (s) de uma unidade; melody = [nota, unidades] ('z' = pausa);
  // bar = unidades por compasso; chords = acorde de cada compasso; arp = tempos (em unidades) do arpejo em cada compasso;
  // offset (opcional) = unidades antes do primeiro compasso (nota de anacruse)
  const songs = [
    {
      unit: 0.32, bar: 6, arp: [0, 2, 4],
      chords: 'CCGCFCFCGCCC'.split(''),
      melody: [
        ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
        ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 2], ['z', 1],
        ['D5', 2], ['D5', 1], ['B4', 3],
        ['C5', 2], ['C5', 1], ['G4', 2], ['z', 1],
        ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1],
        ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 2], ['z', 1],
        ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1],
        ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 2], ['z', 1],
        ['D5', 2], ['D5', 1], ['F5', 1.5], ['D5', 0.5], ['B4', 1],
        ['C5', 3], ['E5', 2], ['z', 1],
        ['C5', 1], ['G4', 1], ['E4', 1], ['G4', 1.5], ['F4', 0.5], ['D4', 1],
        ['C4', 6],
      ],
    },
    {
      unit: 0.42, bar: 4, arp: [0, 1, 2, 3],
      chords: 'CCCCFCGGCCCCFCGC'.split(''),
      melody: [
        ['E4', 1], ['E4', 1], ['E4', 2],
        ['E4', 1], ['E4', 1], ['E4', 2],
        ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5],
        ['E4', 4],
        ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5],
        ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5],
        ['E4', 1], ['D4', 1], ['D4', 1], ['E4', 1],
        ['D4', 2], ['G4', 2],
        ['E4', 1], ['E4', 1], ['E4', 2],
        ['E4', 1], ['E4', 1], ['E4', 2],
        ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5],
        ['E4', 4],
        ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5],
        ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5],
        ['G4', 1], ['G4', 1], ['F4', 1], ['D4', 1],
        ['C4', 4],
      ],
    },
    {
      unit: 0.22, bar: 6, arp: [0, 2, 4], offset: 2,
      chords: 'G C A D B Em C G G D A D G D C G'.split(' '),
      melody: [
        ['D4', 2],
        ['G4', 2], ['G4', 1], ['A4', 1], ['G4', 1], ['F#4', 1],
        ['E4', 2], ['C4', 2], ['E4', 2],
        ['A4', 2], ['A4', 1], ['B4', 1], ['A4', 1], ['G4', 1],
        ['F#4', 2], ['D4', 2], ['D4', 2],
        ['B4', 2], ['B4', 1], ['C5', 1], ['B4', 1], ['A4', 1],
        ['G4', 2], ['E4', 2], ['D4', 1], ['D4', 1],
        ['E4', 2], ['A4', 2], ['F#4', 2],
        ['G4', 4], ['D4', 2],
        ['G4', 2], ['G4', 2], ['G4', 2],
        ['F#4', 4], ['F#4', 2],
        ['G4', 2], ['F#4', 2], ['E4', 2],
        ['D4', 4], ['A4', 2],
        ['B4', 2], ['A4', 1], ['A4', 1], ['G4', 2],
        ['D5', 2], ['D4', 2], ['D4', 1], ['D4', 1],
        ['E4', 2], ['A4', 2], ['F#4', 2],
        ['G4', 6],
      ],
    },
  ];

  // Converte cada música em uma lista de eventos [tempo em segundos, frequência, duração, tipo]
  for (const song of songs) {
    const events = [];
    let t = 0;
    for (const [note, len] of song.melody) {
      if (note !== 'z') events.push({ t: t * song.unit, f: freq(note), d: Math.min(2.4, 0.9 + len * song.unit * 0.6), kind: 'lead' });
      t += len;
    }
    song.length = t * song.unit;
    song.chords.forEach((chord, bar) => {
      const notes = CHORDS[chord];
      song.arp.forEach((at, i) => {
        const note = i === 0 ? notes[0] : notes[(i % 2) + 1];
        events.push({ t: ((song.offset || 0) + bar * song.bar + at) * song.unit, f: freq(note), d: 1.8, kind: i === 0 ? 'bass' : 'arp' });
      });
    });
    song.events = events.sort((a, b) => a.t - b.t);
  }

  // [razão do harmônico, volume] e volume geral de cada tipo de nota
  const VOICES = {
    lead: { partials: [[1, 1], [2, 0.2], [3, 0.05]], vol: 0.5, attack: 0.012 },
    arp:  { partials: [[1, 1], [2, 0.08]], vol: 0.16, attack: 0.03 },
    bass: { partials: [[1, 1]], vol: 0.26, attack: 0.04 },
  };

  let ctx, master, input, session, timer, songStart, songIndex, eventIndex;
  let playing = false;

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.2;
    master.connect(ctx.destination);

    // Filtro que tira o brilho agudo + eco (reverb) gerado a partir de ruído que decai
    input = ctx.createBiquadFilter();
    input.type = 'lowpass';
    input.frequency.value = 2600;

    const length = Math.floor(ctx.sampleRate * 2.4);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.5);
    }
    const reverb = ctx.createConvolver();
    reverb.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = 0.45;

    input.connect(master);
    input.connect(reverb).connect(wet).connect(master);
  }

  function play(ev, time) {
    const voice = VOICES[ev.kind];
    for (const [ratio, level] of voice.partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = ev.f * ratio;
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(voice.vol * level, time + voice.attack);
      gain.gain.exponentialRampToValueAtTime(0.0005, time + ev.d / ratio);
      osc.connect(gain).connect(session);
      osc.start(time);
      osc.stop(time + ev.d + 0.1);
    }
  }

  function schedule() {
    for (;;) {
      const song = songs[songIndex];
      const ev = song.events[eventIndex];
      const time = songStart + ev.t;
      if (time > ctx.currentTime + 0.6) break;
      play(ev, time);
      if (++eventIndex >= song.events.length) {
        songStart += song.length + SONG_GAP;
        songIndex = (songIndex + 1) % songs.length;
        eventIndex = 0;
      }
    }
    timer = setTimeout(schedule, 200);
  }

  function setUI() {
    btn.setAttribute('aria-pressed', String(playing));
    btn.setAttribute('aria-label', playing ? 'Desligar música' : 'Ligar música');
    btn.textContent = playing ? '🔔' : '🔕';
  }

  function start() {
    if (!ctx) init();
    ctx.resume();
    session = ctx.createGain();
    session.connect(input);
    songStart = ctx.currentTime + 0.2;
    songIndex = 0;
    eventIndex = 0;
    playing = true;
    schedule();
    setUI();
  }

  function stop() {
    clearTimeout(timer);
    session.disconnect(); // corta imediatamente as notas já agendadas
    playing = false;
    setUI();
  }

  btn.addEventListener('click', () => {
    if (playing) { stop(); localStorage.setItem('music', 'off'); }
    else { start(); localStorage.setItem('music', 'on'); }
  });

  // Navegadores só liberam áudio após uma interação: começa no primeiro clique/tecla (se não estiver silenciado)
  const firstInteraction = (e) => {
    if (e.target.closest && e.target.closest('#musicBtn')) return;
    document.removeEventListener('pointerdown', firstInteraction);
    document.removeEventListener('keydown', firstInteraction);
    if (!playing && localStorage.getItem('music') !== 'off') start();
  };
  document.addEventListener('pointerdown', firstInteraction);
  document.addEventListener('keydown', firstInteraction);
})();
