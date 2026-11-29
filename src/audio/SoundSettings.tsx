import { useState } from 'react'
import { setSoundPreferences, soundPreferences } from './player'

export function SoundSettings() {
  const [settings, setSettings] = useState(soundPreferences)
  return <section className="panel stack" aria-labelledby="sound-heading">
    <h2 id="sound-heading">Sound</h2>
    <label><input type="checkbox" checked={settings.music} onChange={event => {
      const next = { ...settings, music: event.target.checked }
      setSoundPreferences(next)
      setSettings(next)
    }} /> Main menu music</label>
    <label><input type="checkbox" checked={settings.effects} onChange={event => {
      const next = { ...settings, effects: event.target.checked }
      setSoundPreferences(next)
      setSettings(next)
    }} /> Driving sound effects</label>
  </section>
}
