import { defaultSound, readSoundPreferences, shouldPlayMusic, synthesize } from './sound-design'
import type { Cue, SoundPreferences, Track } from './sound-design'

const storageKey = 'road-ready-sd-sound'
function loadPreferences() {
  try { return readSoundPreferences(localStorage.getItem(storageKey)) } catch { return defaultSound }
}

let preferences = loadPreferences()
let context: AudioContext | undefined
let menuSource: AudioBufferSourceNode | undefined
let onMenu = false
const buffers = new Map<Track, AudioBuffer>()
const activeCues = new Set<AudioBufferSourceNode>()

export function soundPreferences() { return preferences }

function play(track: Track, loop: boolean) {
  if (!context || context.state !== 'running') return
  let buffer = buffers.get(track)
  if (!buffer) {
    const samples = synthesize(track, context.sampleRate)
    buffer = context.createBuffer(1, samples.length, context.sampleRate)
    buffer.getChannelData(0).set(samples)
    buffers.set(track, buffer)
  }
  const source = context.createBufferSource()
  const gain = context.createGain()
  gain.gain.value = loop ? .24 : .36
  source.buffer = buffer
  source.loop = loop
  source.connect(gain).connect(context.destination)
  if (!loop) activeCues.add(source)
  source.onended = () => {
    source.disconnect()
    gain.disconnect()
    activeCues.delete(source)
  }
  source.start()
  return source
}

function syncMenu() {
  if (shouldPlayMusic(preferences, onMenu, !document.hidden)) {
    menuSource ??= play('menu', true)
  } else if (menuSource) {
    menuSource.stop()
    menuSource = undefined
  }
}

function stopCues() {
  for (const cue of activeCues) cue.stop()
  activeCues.clear()
}

function unlockAudio() {
  if ((!preferences.music && !preferences.effects) || document.hidden) return
  try {
    context ??= new AudioContext()
    if (context.state === 'running') syncMenu()
    else void context.resume().then(syncMenu).catch(() => undefined)
  } catch { /* The app remains usable on browsers without audio support. */ }
}

export function setSoundPreferences(next: SoundPreferences) {
  preferences = next
  try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* Keep the current session setting. */ }
  if (!preferences.effects) stopCues()
  syncMenu()
  unlockAudio()
}

export function playCue(cue: Cue) {
  if (preferences.effects && !document.hidden) play(cue, false)
}

export function watchSound() {
  function visibilityChanged() {
    syncMenu()
    if (document.hidden) {
      stopCues()
      void context?.suspend().catch(() => undefined)
    } else if (context) unlockAudio()
  }
  function afterGesture() { unlockAudio() }
  document.addEventListener('visibilitychange', visibilityChanged)
  document.addEventListener('click', afterGesture, true)
  return () => {
    document.removeEventListener('visibilitychange', visibilityChanged)
    document.removeEventListener('click', afterGesture, true)
    setAudioMenu(false)
    stopCues()
  }
}

export function setAudioMenu(menu: boolean) {
  onMenu = menu
  syncMenu()
}
