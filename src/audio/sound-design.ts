export type Cue = 'correct' | 'incorrect' | 'ignition' | 'reward'
export type Track = Cue | 'menu'
export type SoundPreferences = { music: boolean; effects: boolean }

export const defaultSound: SoundPreferences = { music: false, effects: false }

export function readSoundPreferences(raw: string | null): SoundPreferences {
  try {
    const value = (raw ? JSON.parse(raw) : null) as Partial<SoundPreferences> | null
    return { music: value?.music === true, effects: value?.effects === true }
  } catch { return defaultSound }
}

export function shouldPlayMusic(preferences: SoundPreferences, menu: boolean, visible: boolean) {
  return preferences.music && menu && visible
}

const tau = Math.PI * 2
const tone = (phase: number) => Math.sin(tau * phase)
const note = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
const chords = [[52, 59, 64, 67], [48, 55, 60, 64], [55, 62, 67, 71], [50, 57, 62, 66]]
const beat = 60 / 92
const decay = (time: number, duration: number) => time < 0 || time >= duration ? 0 : Math.min(time / .018, 1) * (1 - time / duration) ** 2

function menuSample(time: number) {
  const chord = chords[Math.floor(time / (4 * beat)) % chords.length]
  const barTime = time % (4 * beat)
  let value = 0
  for (let step = 0; step < 8; step++) {
    const age = barTime - step * beat / 2
    const envelope = decay(age, beat * .7)
    if (envelope === 0) continue
    const pitch = note(chord[step % chord.length])
    value += .22 * envelope * (tone(age * pitch) + .22 * tone(age * pitch * 2))
  }
  for (const step of [0, 2]) {
    const age = barTime - step * beat
    value += .17 * decay(age, beat * 1.7) * tone(age * note(chord[0] - 12))
  }
  return value
}

function cueSample(track: Cue, t: number, duration: number) {
  const envelope = Math.min(t / .024, 1, (duration - t) / .095)
  switch (track) {
    case 'correct': {
      const upper = t - .105
      return .55 * (decay(t, .16) * tone(t * note(72)) + decay(upper, duration - .105) * tone(upper * note(79)))
    }
    case 'incorrect':
      // Two warm harmonics make a soft, short horn rather than a road-volume alert.
      return .28 * envelope * (tone(t * 247) + .62 * tone(t * 311) + .2 * tone(t * 494))
    case 'ignition': {
      const phase = 34 * t + 37 * t * t
      const turns = t < .3 ? .43 + .57 * tone(t * 12) ** 2 : 1
      return .32 * envelope * turns * (tone(phase) + .34 * tone(phase * 3) + .23 * tone(phase * 6))
    }
    case 'reward': {
      const phase = 43 * t + 84 * t * t
      return envelope * (.29 * (tone(phase) + .32 * tone(phase * 4)) + .15 * decay(t - .29, .54) * tone(t * 523.25))
    }
  }
}

const cueLengths = { correct: .31, incorrect: .38, ignition: .8, reward: .88 }

export function synthesize(track: Track, sampleRate: number) {
  const duration = track === 'menu' ? beat * 4 * chords.length : cueLengths[track]
  const samples = new Float32Array(Math.ceil(duration * sampleRate))
  for (let i = 0; i < samples.length; i++) {
    const time = i / sampleRate
    samples[i] = track === 'menu' ? menuSample(time) : cueSample(track, time, duration)
  }
  return samples
}
