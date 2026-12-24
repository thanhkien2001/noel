/**
 * Cheerful Christmas Playlist Audio Engine
 * - 4 lively, upbeat holiday classics synthesized cleanly via Web Audio API:
 *   1) Jingle Bells (Rộn ràng, 142 BPM + chuông lục lạc)
 *   2) We Wish You a Merry Christmas (Vui tươi, 152 BPM waltz)
 *   3) Deck the Halls (Tưng bừng, 146 BPM)
 *   4) Joy to the World (Hân hoan, 134 BPM)
 * - Auto-advances smoothly through the playlist (or pick any song directly)
 * - Supports optional custom .mp3 URLs in gifts.json -> customAudio[trackId]
 * - Refined holiday SFX (tree light-up, hover bell, gift burst, card flip, star chime)
 */

const PLAYLIST = [
  { id: 'merry-christmas', title: 'We Wish You a Merry Christmas', subtitle: 'Vui tươi · Nhịp waltz', bpm: 152, meter: 3 },
  { id: 'jingle-bells', title: 'Jingle Bells', subtitle: 'Rộn ràng · Chuông tuần lộc', bpm: 142, meter: 4 },
  { id: 'deck-the-halls', title: 'Deck the Halls', subtitle: 'Tưng bừng · Lễ hội', bpm: 146, meter: 4 },
  { id: 'joy-to-the-world', title: 'Joy to the World', subtitle: 'Hân hoan · Chuông ngân', bpm: 134, meter: 4 }
];

const CHORDS = {
  C: [48, 55, 60, 64],
  F: [53, 57, 60, 65],
  G: [43, 55, 59, 62],
  G7: [43, 53, 59, 62],
  D: [50, 54, 57, 62],
  D7: [50, 54, 60, 62],
  Dm: [50, 53, 57, 62],
  Em: [52, 55, 59, 64],
  A7: [45, 55, 57, 61]
};

// Note tuple: [melodyMidi | null, beats, chordName | null, bassMidi | null, accentSleigh?]
const SCORES = {
  'jingle-bells': [
    // Iconic cheerful chorus
    [76, 1, 'C', 48, 1], [76, 1, null, 55, 1], [76, 2, 'C', 48, 1],
    [76, 1, 'C', 48, 1], [76, 1, null, 55, 1], [76, 2, 'C', 48, 1],
    [76, 1, 'C', 48, 1], [79, 1, null, 55, 1], [72, 1.5, 'C', 48, 1], [74, 0.5, null, null, 0],
    [76, 3, 'C', 48, 1], [null, 1, 'C', 55, 1],

    [77, 1, 'F', 53, 1], [77, 1, null, 48, 1], [77, 1.5, 'F', 53, 1], [77, 0.5, null, null, 0],
    [77, 1, 'C', 48, 1], [76, 1, null, 55, 1], [76, 1, 'C', 48, 1], [76, 0.5, null, null, 0], [76, 0.5, null, null, 0],
    [76, 1, 'D7', 50, 1], [74, 1, null, 57, 1], [74, 1, 'D7', 50, 1], [76, 1, null, 54, 1],
    [74, 2, 'G7', 43, 1], [79, 2, 'G7', 55, 1],

    [76, 1, 'C', 48, 1], [76, 1, null, 55, 1], [76, 2, 'C', 48, 1],
    [76, 1, 'C', 48, 1], [76, 1, null, 55, 1], [76, 2, 'C', 48, 1],
    [76, 1, 'C', 48, 1], [79, 1, null, 55, 1], [72, 1.5, 'C', 48, 1], [74, 0.5, null, null, 0],
    [76, 3, 'C', 48, 1], [null, 1, 'C', 55, 1],

    [77, 1, 'F', 53, 1], [77, 1, null, 48, 1], [77, 1.5, 'F', 53, 1], [77, 0.5, null, null, 0],
    [77, 1, 'C', 48, 1], [76, 1, null, 55, 1], [76, 1, 'C', 48, 1], [76, 0.5, null, null, 0], [76, 0.5, null, null, 0],
    [79, 1, 'G7', 43, 1], [79, 1, null, 55, 1], [77, 1, 'G7', 43, 1], [74, 1, null, 55, 1],
    [72, 3, 'C', 48, 1], [null, 1, null, 55, 1],

    // Lively verse ("Dashing through the snow...")
    [67, 1, 'C', 48, 1], [76, 1, null, 55, 1], [74, 1, 'C', 48, 1], [72, 1, null, 55, 1],
    [67, 3, 'C', 48, 1], [67, 0.5, null, null, 0], [67, 0.5, null, null, 0],
    [67, 1, 'C', 48, 1], [76, 1, null, 55, 1], [74, 1, 'C', 48, 1], [72, 1, null, 55, 1],
    [69, 3, 'F', 53, 1], [null, 1, 'F', 48, 1],
    [69, 1, 'F', 53, 1], [77, 1, null, 48, 1], [76, 1, 'Dm', 50, 1], [74, 1, null, 57, 1],
    [71, 3, 'G7', 43, 1], [null, 1, 'G7', 55, 1],
    [79, 1, 'G7', 43, 1], [79, 1, null, 55, 1], [77, 1, 'G7', 43, 1], [74, 1, null, 55, 1],
    [76, 3, 'C', 48, 1], [null, 1, 'C', 55, 1],

    [67, 1, 'C', 48, 1], [76, 1, null, 55, 1], [74, 1, 'C', 48, 1], [72, 1, null, 55, 1],
    [67, 3, 'C', 48, 1], [null, 1, 'C', 55, 1],
    [67, 1, 'C', 48, 1], [76, 1, null, 55, 1], [74, 1, 'C', 48, 1], [72, 1, null, 55, 1],
    [69, 3, 'F', 53, 1], [69, 1, 'F', 48, 1],
    [69, 1, 'F', 53, 1], [77, 1, null, 48, 1], [76, 1, 'Dm', 50, 1], [74, 1, null, 57, 1],
    [79, 1, 'G7', 43, 1], [79, 1, null, 55, 1], [79, 1, 'G7', 43, 1], [79, 1, null, 55, 1],
    [81, 1, 'G7', 43, 1], [79, 1, null, 55, 1], [77, 1, 'G7', 43, 1], [74, 1, null, 55, 1],
    [72, 3, 'C', 48, 1], [null, 1, null, null, 0]
  ],

  'merry-christmas': [
    // Bright cheerful 3/4 waltz in G major (transposed up an octave for sparkling bells)
    [74, 1, null, null, 0],
    [79, 1, 'G', 43, 1], [79, 0.5, 'G', null, 1], [81, 0.5, null, null, 0], [79, 0.5, 'G', null, 1], [78, 0.5, null, null, 0],
    [76, 1, 'C', 48, 1], [76, 1, 'C', null, 1], [76, 1, 'C', null, 1],
    [81, 1, 'A7', 45, 1], [81, 0.5, 'A7', null, 1], [83, 0.5, null, null, 0], [81, 0.5, 'A7', null, 1], [79, 0.5, null, null, 0],
    [78, 1, 'D7', 50, 1], [74, 1, 'D7', null, 1], [74, 1, 'D7', null, 1],

    [83, 1, 'G', 43, 1], [83, 0.5, 'G', null, 1], [84, 0.5, null, null, 0], [83, 0.5, 'G', null, 1], [81, 0.5, null, null, 0],
    [79, 1, 'Em', 52, 1], [76, 1, 'C', 48, 1], [74, 0.5, null, null, 1], [74, 0.5, null, null, 0],
    [76, 1, 'C', 48, 1], [81, 1, 'A7', 45, 1], [78, 1, 'D7', 50, 1],
    [79, 2, 'G', 43, 1], [74, 1, 'G', null, 1],

    // Bridge ("Good tidings we bring...")
    [79, 1, 'G', 43, 1], [79, 1, 'G', null, 1], [79, 1, 'G', null, 1],
    [78, 2, 'D', 50, 1], [78, 1, 'D', null, 1],
    [79, 1, 'Em', 52, 1], [78, 1, 'Em', null, 1], [76, 1, 'Em', null, 1],
    [74, 2, 'D', 50, 1], [81, 1, 'D7', null, 1],
    [83, 1, 'G', 43, 1], [81, 1, 'G', null, 1], [79, 1, 'G', null, 1],
    [86, 1, 'D', 50, 1], [74, 1, 'Em', 52, 1], [74, 0.5, null, null, 1], [74, 0.5, null, null, 0],
    [76, 1, 'C', 48, 1], [81, 1, 'A7', 45, 1], [78, 1, 'D7', 50, 1],
    [79, 3, 'G', 43, 1], [null, 1, null, null, 0]
  ],

  'deck-the-halls': [
    // Phrase A (C major: cheerful, bouncy!)
    [79, 1.5, 'C', 48, 1], [77, 0.5, null, null, 0], [76, 1, 'C', 55, 1], [74, 1, null, 52, 1],
    [72, 1, 'C', 48, 1], [74, 1, null, 55, 1], [76, 1, 'C', 48, 1], [72, 1, null, 55, 1],
    [74, 0.5, 'G7', 43, 1], [76, 0.5, null, null, 0], [77, 0.5, 'F', 53, 1], [74, 0.5, null, null, 0], [76, 1.5, 'C', 48, 1], [74, 0.5, null, null, 0],
    [72, 1, 'G7', 43, 1], [71, 1, null, 55, 1], [72, 2, 'C', 48, 1],

    // Phrase A repeat
    [79, 1.5, 'C', 48, 1], [77, 0.5, null, null, 0], [76, 1, 'C', 55, 1], [74, 1, null, 52, 1],
    [72, 1, 'C', 48, 1], [74, 1, null, 55, 1], [76, 1, 'C', 48, 1], [72, 1, null, 55, 1],
    [74, 0.5, 'G7', 43, 1], [76, 0.5, null, null, 0], [77, 0.5, 'F', 53, 1], [74, 0.5, null, null, 0], [76, 1.5, 'C', 48, 1], [74, 0.5, null, null, 0],
    [72, 1, 'G7', 43, 1], [71, 1, null, 55, 1], [72, 2, 'C', 48, 1],

    // Phrase B ("Don we now our gay apparel...")
    [74, 1.5, 'G7', 43, 1], [76, 0.5, null, null, 0], [77, 1, 'G7', 55, 1], [74, 1, null, 50, 1],
    [76, 1.5, 'C', 48, 1], [77, 0.5, null, null, 0], [79, 1, 'C', 55, 1], [74, 1, 'G', 43, 1],
    [76, 0.5, 'D7', 50, 1], [78, 0.5, null, null, 0], [79, 1, 'G', 43, 1], [81, 0.5, 'D7', 50, 1], [83, 0.5, null, null, 0], [84, 1, 'C', 48, 1],
    [83, 1, 'G', 43, 1], [81, 1, 'D7', 50, 1], [79, 2, 'G', 43, 1],

    // Phrase A' grand climax ("Troll the ancient Yuletide carol...")
    [79, 1.5, 'C', 48, 1], [77, 0.5, null, null, 0], [76, 1, 'C', 55, 1], [74, 1, null, 52, 1],
    [72, 1, 'C', 48, 1], [74, 1, null, 55, 1], [76, 1, 'C', 48, 1], [72, 1, null, 55, 1],
    [81, 0.5, 'F', 53, 1], [81, 0.5, null, null, 0], [81, 0.5, 'F', 48, 1], [81, 0.5, null, null, 0], [79, 1.5, 'C', 48, 1], [77, 0.5, null, null, 0],
    [76, 1, 'C', 48, 1], [74, 1, 'G7', 43, 1], [72, 2, 'C', 48, 1], [null, 1, null, null, 0]
  ],

  'joy-to-the-world': [
    // Joyful triumphant bell arrangement in C major
    [84, 1.5, 'C', 48, 1], [83, 1, null, 55, 1], [81, 0.5, null, null, 0],
    [79, 2, 'C', 48, 1], [77, 1, 'F', 53, 1],
    [76, 1.5, 'C', 48, 1], [74, 1.5, 'G7', 43, 1],
    [72, 2, 'C', 48, 1], [79, 1, 'C', 55, 1],

    [81, 2, 'F', 53, 1], [81, 1, 'F', 48, 1],
    [83, 2, 'G', 43, 1], [83, 1, 'G7', 55, 1],
    [84, 2, 'C', 48, 1], [84, 0.5, null, null, 1], [84, 0.5, null, null, 0],

    [84, 1, 'C', 48, 1], [83, 1, null, 55, 1], [81, 1, 'F', 53, 1], [79, 1, 'C', 48, 1],
    [79, 1.5, 'C', 48, 1], [77, 0.5, null, null, 0], [76, 1, 'C', 55, 1], [84, 1, 'C', 48, 1],
    [84, 1, 'C', 48, 1], [83, 1, null, 55, 1], [81, 1, 'F', 53, 1], [79, 1, 'C', 48, 1],
    [79, 1.5, 'C', 48, 1], [77, 0.5, null, null, 0], [76, 1, 'C', 55, 1], [76, 1, 'C', 48, 1],

    [76, 1, 'C', 48, 1], [76, 1, null, 55, 1], [76, 1, 'C', 48, 1], [76, 0.5, null, null, 0], [77, 0.5, null, null, 0],
    [79, 2.5, 'G', 43, 1], [77, 0.5, null, null, 0], [76, 0.5, null, null, 0],
    [74, 1, 'G7', 43, 1], [74, 1, null, 55, 1], [74, 1, 'G7', 43, 1], [74, 0.5, null, null, 0], [76, 0.5, null, null, 0],
    [77, 2.5, 'F', 53, 1], [76, 0.5, null, null, 0], [74, 0.5, null, null, 0],

    [76, 1, 'C', 48, 1], [84, 2, 'C', 55, 1], [81, 1, 'F', 53, 1],
    [79, 1.5, 'C', 48, 1], [77, 0.5, null, null, 0], [76, 1, 'C', 55, 1], [77, 1, 'F', 53, 1],
    [76, 2, 'C', 48, 1], [74, 2, 'G7', 43, 1],
    [72, 3, 'C', 48, 1], [null, 1, null, null, 0]
  ]
};

function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class ChristmasAudio {
  constructor(customAudio = {}, onTrackChange = null) {
    this.customAudio = customAudio || {};
    this.onTrackChange = onTrackChange;
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.reverbNode = null;
    this.sleighNoiseBuffer = null;

    this.trackIndex = 0;
    this.muted = true;
    this.initialized = false;
    this.noteTimer = null;
    this.htmlAudioEl = null;

    this.stepIndex = 0;
    this.lastHoverTime = 0;
    this.ducked = false;
  }

  static getPlaylist() {
    return PLAYLIST;
  }

  getCurrentTrack() {
    return PLAYLIST[this.trackIndex];
  }

  _ensureContext() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();

    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -15;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.008;
    comp.release.value = 0.18;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = 0.74;

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.44;

    // Bright, warm festive room reverb
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this._createReverbImpulse(1.65, 3.0);

    const reverbWet = this.ctx.createGain();
    reverbWet.gain.value = 0.28;

    this.bgmGain.connect(comp);
    this.bgmGain.connect(this.reverbNode);
    this.sfxGain.connect(comp);
    this.sfxGain.connect(this.reverbNode);
    this.reverbNode.connect(reverbWet);
    reverbWet.connect(comp);

    comp.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Pre-generate crisp sleigh-bell shaker noise buffer once
    const len = Math.floor(this.ctx.sampleRate * 0.09);
    this.sleighNoiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.sleighNoiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    this.initialized = true;
  }

  _createReverbImpulse(seconds, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = Math.random() * 2 - 1;
        lp = lp * 0.55 + white * 0.45;
        data[i] = lp * env;
      }
    }
    return impulse;
  }

  async start(withMusic = true) {
    this._ensureContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume().catch(() => {});
    }

    if (withMusic) {
      this.muted = false;
      this._fadeMaster(0.86, 1.2);
      this._startCurrentTrack();
    } else {
      this.muted = true;
      this._fadeMaster(0.0001, 0.2);
    }
  }

  _fadeMaster(target, duration = 0.5) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.exponentialRampToValueAtTime(Math.max(target, 0.0001), now + duration);
  }

  setMuted(muted) {
    this._ensureContext();
    this.muted = muted;
    if (!this.ctx) return;

    if (muted) {
      this._fadeMaster(0.0001, 0.35);
      this._stopPlayback();
    } else {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      this._fadeMaster(0.86, 0.8);
      this._startCurrentTrack();
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return !this.muted;
  }

  selectTrack(trackId) {
    const idx = PLAYLIST.findIndex((t) => t.id === trackId);
    if (idx < 0) return this.getCurrentTrack();
    this.trackIndex = idx;
    this.stepIndex = 0;
    if (this.muted) {
      this.setMuted(false);
    } else {
      this._stopPlayback();
      this._startCurrentTrack();
    }
    this.onTrackChange?.(this.getCurrentTrack());
    return this.getCurrentTrack();
  }

  nextTrack(autoAdvance = false) {
    this.trackIndex = (this.trackIndex + 1) % PLAYLIST.length;
    this.stepIndex = 0;
    if (!this.muted) {
      this._stopPlayback();
      this._startCurrentTrack();
    } else if (!autoAdvance) {
      this.setMuted(false);
    }
    this.onTrackChange?.(this.getCurrentTrack());
    return this.getCurrentTrack();
  }

  setDucking(isDucked) {
    this.ducked = isDucked;
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    this.bgmGain.gain.cancelScheduledValues(now);
    this.bgmGain.gain.setTargetAtTime(isDucked ? 0.14 : 0.74, now, 0.2);
    if (this.htmlAudioEl) {
      this.htmlAudioEl.volume = isDucked ? 0.15 : 0.68;
    }
  }

  _stopPlayback() {
    if (this.noteTimer) {
      clearTimeout(this.noteTimer);
      this.noteTimer = null;
    }
    if (this.htmlAudioEl) {
      this.htmlAudioEl.pause();
      this.htmlAudioEl.onended = null;
    }
  }

  _startCurrentTrack() {
    this._stopPlayback();
    if (this.muted || !this.ctx) return;

    const track = this.getCurrentTrack();
    const customUrl = this.customAudio?.[track.id];
    if (customUrl) {
      if (!this.htmlAudioEl || this.htmlAudioEl.src !== customUrl) {
        this.htmlAudioEl = new Audio(customUrl);
      }
      this.htmlAudioEl.currentTime = 0;
      this.htmlAudioEl.volume = this.ducked ? 0.15 : 0.68;
      this.htmlAudioEl.onended = () => this.nextTrack(true);
      this.htmlAudioEl.play().catch(() => {});
      return;
    }

    const score = SCORES[track.id] || SCORES['jingle-bells'];
    const beatMs = (60 / track.bpm) * 1000;
    const beatSec = 60 / track.bpm;

    const scheduleStep = () => {
      if (this.muted || !this.ctx) return;

      if (this.stepIndex >= score.length) {
        // Smoothly move to the next joyful Christmas track in the playlist!
        this.noteTimer = setTimeout(() => {
          this.nextTrack(true);
        }, 650);
        return;
      }

      const [melody, beats, chordName, bass, sleigh] = score[this.stepIndex];
      const now = this.ctx.currentTime + 0.025;
      const durSec = Math.max(beats * beatSec, 0.18);

      if (melody) {
        this._playFestiveBellLead(melody, now, Math.min(durSec * 1.18, 1.35), 0.145);
      }
      if (chordName && CHORDS[chordName]) {
        this._playHolidayChord(CHORDS[chordName], now, Math.min(durSec * 0.95, 0.72), 0.048);
      }
      if (bass) {
        this._playBouncyBass(bass, now, Math.min(durSec * 0.9, 0.55), 0.13);
      }
      if (sleigh) {
        this._playSleighBell(now, 0.052);
        // Play cheerful upbeat jingle bounce on longer notes
        if (beats >= 2) {
          this._playSleighBell(now + beatSec, 0.038);
        }
        if (beats >= 3) {
          this._playSleighBell(now + beatSec * 2, 0.036);
        }
      }

      this.stepIndex++;
      this.noteTimer = setTimeout(scheduleStep, beats * beatMs);
    };

    scheduleStep();
  }

  /* ==================== CHEERFUL HOLIDAY INSTRUMENTS ==================== */

  _playFestiveBellLead(midi, startTime, duration, volume) {
    const freq = midiToHz(midi);

    // Bright celesta/marimba-bell core
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, startTime);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3400, startTime);
    lp.frequency.exponentialRampToValueAtTime(1400, startTime + duration);

    const g1 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.0001, startTime);
    g1.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    g1.gain.exponentialRampToValueAtTime(volume * 0.42, startTime + Math.min(0.24, duration * 0.45));
    g1.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.0001, startTime);
    g2.gain.linearRampToValueAtTime(volume * 0.28, startTime + 0.006);
    g2.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.min(0.22, duration * 0.4));

    osc1.connect(lp);
    lp.connect(g1);
    osc2.connect(g2);
    g1.connect(this.bgmGain);
    g2.connect(this.bgmGain);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.05);
    osc2.stop(startTime + duration + 0.05);
  }

  _playHolidayChord(notes, startTime, duration, volumePerNote) {
    notes.forEach((midi, i) => {
      const t = startTime + i * 0.012;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToHz(midi), t);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1450, t);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(volumePerNote, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(lp);
      lp.connect(g);
      g.connect(this.bgmGain);
      osc.start(t);
      osc.stop(t + duration + 0.04);
    });
  }

  _playBouncyBass(midi, startTime, duration, volume) {
    const freq = midiToHz(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    const oscBody = this.ctx.createOscillator();
    oscBody.type = 'triangle';
    oscBody.frequency.setValueAtTime(freq, startTime);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, startTime);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(volume, startTime + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(g);
    oscBody.connect(lp);
    lp.connect(g);
    g.connect(this.bgmGain);

    osc.start(startTime);
    oscBody.start(startTime);
    osc.stop(startTime + duration + 0.04);
    oscBody.stop(startTime + duration + 0.04);
  }

  _playSleighBell(startTime, volume) {
    if (!this.sleighNoiseBuffer) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.sleighNoiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(6400 + Math.random() * 1400, startTime);
    hp.Q.value = 3.2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, startTime);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.bgmGain);
    src.start(startTime);

    // Subtle metallic jingle twinkle harmonic
    const bell = this.ctx.createOscillator();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(4200 + Math.random() * 900, startTime);
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.0001, startTime);
    bg.gain.linearRampToValueAtTime(volume * 0.22, startTime + 0.005);
    bg.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.07);
    bell.connect(bg);
    bg.connect(this.bgmGain);
    bell.start(startTime);
    bell.stop(startTime + 0.08);
  }

  /* ==================== REFINED SFX ==================== */

  _canPlaySfx() {
    return !this.muted && this.ctx && this.ctx.state === 'running';
  }

  playTreeLightUp() {
    if (!this._canPlaySfx()) return;
    const now = this.ctx.currentTime;
    const notes = [60, 64, 67, 72, 76, 79, 84];
    notes.forEach((m, i) => {
      this._sfxChime(m, now + i * 0.1, 1.15, 0.11);
    });
  }

  playHoverBell() {
    if (!this._canPlaySfx()) return;
    const now = performance.now();
    if (now - this.lastHoverTime < 220) return;
    this.lastHoverTime = now;
    const t = this.ctx.currentTime;
    const note = 84 + Math.floor(Math.random() * 3) * 2;
    this._sfxChime(note, t, 0.4, 0.05);
  }

  playUnwrapBurst() {
    if (!this._canPlaySfx()) return;
    const now = this.ctx.currentTime;
    this._playNoiseBurst(0.24, 1200, 3200, 0.09);
    const harp = [67, 72, 76, 79, 84, 88, 91];
    harp.forEach((m, i) => {
      this._sfxChime(m, now + 0.04 + i * 0.05, 1.35, 0.12);
    });
  }

  playCardFlip() {
    if (!this._canPlaySfx()) return;
    this._playNoiseBurst(0.13, 900, 2400, 0.075);
  }

  playStarMagic() {
    if (!this._canPlaySfx()) return;
    const now = this.ctx.currentTime;
    [72, 76, 79, 84, 88, 96].forEach((m, i) => {
      this._sfxChime(m, now + i * 0.065, 1.65, 0.13);
    });
  }

  _sfxChime(midi, startTime, duration, volume) {
    const freq = midiToHz(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    const over = this.ctx.createOscillator();
    over.type = 'sine';
    over.frequency.setValueAtTime(freq * 2, startTime);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const gOver = this.ctx.createGain();
    gOver.gain.setValueAtTime(0.24, startTime);
    gOver.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.45);

    osc.connect(g);
    over.connect(gOver);
    gOver.connect(g);
    g.connect(this.sfxGain);

    osc.start(startTime);
    over.start(startTime);
    osc.stop(startTime + duration + 0.05);
    over.stop(startTime + duration + 0.05);
  }

  _playNoiseBurst(duration, freqStart, freqEnd, volume) {
    const len = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freqStart, this.ctx.currentTime);
    bp.frequency.exponentialRampToValueAtTime(freqEnd, this.ctx.currentTime + duration);
    bp.Q.value = 1.4;

    const g = this.ctx.createGain();
    g.gain.value = volume;

    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }
}
