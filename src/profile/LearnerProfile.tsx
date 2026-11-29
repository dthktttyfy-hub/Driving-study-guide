import { useEffect, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import type { Progress, Update } from '../state/model'
import { blankProfile, nameLimit, normalizeProfile, vehicleColors, vehicles } from './profile'
import type { LearnerProfile } from './profile'
import './profile.css'

function VehiclePreview({ selection }: { selection: NonNullable<LearnerProfile['vehicle']> }) {
  const vehicle = vehicles.find(entry => entry.id === selection.id)
  const color = vehicleColors.find(entry => entry.id === selection.color)
  if (!vehicle || !color) return null
  return <figure className="vehicle-preview">
    <div className="vehicle-art" aria-hidden="true" style={{ '--body-shape': vehicle.shape, '--paint': color.hex } as CSSProperties}>
      <span className="vehicle-body" /><span className="vehicle-wheel front" /><span className="vehicle-wheel rear" />
    </div>
    <figcaption>{color.name} · {vehicle.name}</figcaption>
  </figure>
}

export function LearnerBadge({ profile }: { profile?: LearnerProfile }) {
  if (!profile?.firstName && !profile?.vehicle) return null
  return <aside className="panel learner-badge" aria-label="Your driving profile">
    {profile.firstName && <p>Ready to drive, {profile.firstName}?</p>}
    {profile.vehicle && <VehiclePreview selection={profile.vehicle} />}
  </aside>
}

export function ProfileSettings({ profile, update }: { profile?: LearnerProfile; update: Update }) {
  const [draft, setDraft] = useState(profile ?? blankProfile)
  const [color, setColor] = useState<NonNullable<LearnerProfile['vehicle']>['color']>(profile?.vehicle?.color ?? vehicleColors[0].id)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const firstName = profile?.firstName ?? ''
  const lastName = profile?.lastName ?? ''
  const vehicleId = profile?.vehicle?.id
  const savedColor = profile?.vehicle?.color
  useEffect(() => {
    setDraft({ firstName, lastName, vehicle: vehicleId && savedColor ? { id: vehicleId, color: savedColor } : null })
    setColor(savedColor ?? vehicleColors[0].id)
  }, [firstName, lastName, vehicleId, savedColor])

  async function save(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    const selection = event ? normalizeProfile(draft) : undefined
    setSaving(true)
    setNotice('')
    try {
      await update(progress => {
        const next: Progress = { ...progress }
        if (selection) next.profile = selection
        else delete next.profile
        return next
      })
      if (!selection) { setDraft(blankProfile); setColor(vehicleColors[0].id) }
      setNotice(selection ? 'Profile saved.' : 'Profile cleared.')
    } catch { /* The shared save error explains how to retry. */ }
    finally { setSaving(false) }
  }

  return <section className="panel stack" aria-labelledby="profile-heading">
    <h2 id="profile-heading">Your driving profile</h2>
    <form className="stack profile-form" onSubmit={event => void save(event)}>
      <label>First name<input maxLength={nameLimit} autoComplete="given-name" value={draft.firstName} onChange={event => setDraft({ ...draft, firstName: event.target.value })} /></label>
      <label>Last name<input maxLength={nameLimit} autoComplete="family-name" value={draft.lastName} onChange={event => setDraft({ ...draft, lastName: event.target.value })} /></label>
      <label>Vehicle<select value={draft.vehicle?.id ?? ''} onChange={event => {
        const vehicle = vehicles.find(entry => entry.id === event.target.value)
        setDraft({ ...draft, vehicle: vehicle ? { id: vehicle.id, color } : null })
      }}>
        <option value="">No vehicle selected</option>
        {vehicles.map(vehicle => <option key={vehicle.id} value={vehicle.id}>{vehicle.name}</option>)}
      </select></label>
      {draft.vehicle && <><label>Vehicle color<select value={color} onChange={event => {
        const chosen = vehicleColors.find(entry => entry.id === event.target.value)
        if (!chosen || !draft.vehicle) return
        setColor(chosen.id)
        setDraft({ ...draft, vehicle: { ...draft.vehicle, color: chosen.id } })
      }}>{vehicleColors.map(color => <option key={color.id} value={color.id}>{color.name}</option>)}</select></label>
        <VehiclePreview selection={draft.vehicle} /></>}
      <div className="profile-actions">
        <button className="action" disabled={saving}>Save profile</button>
        <button type="button" className="action secondary" disabled={saving} onClick={() => void save()}>Clear profile</button>
      </div>
      {notice && <p role="status">{notice}</p>}
      <p className="muted">Your profile is optional and included when you export a Files backup.</p>
    </form>
  </section>
}
