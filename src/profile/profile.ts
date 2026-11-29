export const vehicles = [
  { id: 'compact-pickup', name: 'Compact pickup', shape: '0 53%, 14% 42%, 27% 41%, 36% 15%, 56% 15%, 62% 44%, 95% 44%, 99% 60%, 96% 86%, 3% 86%' },
  { id: 'midsize-pickup', name: 'Midsize pickup', shape: '0 57%, 7% 37%, 26% 35%, 36% 10%, 65% 10%, 73% 40%, 98% 40%, 100% 76%, 97% 86%, 2% 86%' },
  { id: 'heavy-pickup', name: 'Heavy-duty pickup', shape: '0 44%, 5% 31%, 25% 30%, 34% 5%, 67% 5%, 75% 27%, 98% 28%, 100% 40%, 100% 86%, 0 86%' },
  { id: 'compact-suv', name: 'Compact SUV', shape: '0 65%, 10% 43%, 28% 34%, 39% 15%, 73% 13%, 86% 28%, 96% 46%, 100% 72%, 96% 86%, 2% 86%' },
  { id: 'family-suv', name: 'Family SUV', shape: '0 59%, 7% 36%, 26% 34%, 37% 12%, 88% 10%, 97% 25%, 100% 73%, 97% 86%, 3% 86%' },
  { id: 'offroad-suv', name: 'Off-road SUV', shape: '0 43%, 5% 30%, 27% 30%, 33% 7%, 91% 7%, 95% 23%, 96% 47%, 100% 53%, 99% 86%, 0 86%' },
  { id: 'hatchback', name: 'Hatchback', shape: '0 68%, 7% 52%, 29% 46%, 39% 26%, 72% 25%, 85% 35%, 97% 55%, 100% 76%, 95% 86%, 3% 86%' },
  { id: 'sedan', name: 'Sedan', shape: '0 68%, 12% 51%, 29% 50%, 42% 28%, 68% 29%, 83% 51%, 96% 55%, 100% 77%, 96% 86%, 3% 86%' },
  { id: 'coupe', name: 'Coupe', shape: '0 74%, 6% 61%, 31% 51%, 43% 33%, 59% 32%, 78% 45%, 95% 60%, 100% 76%, 96% 86%, 2% 86%' },
  { id: 'wagon', name: 'Wagon', shape: '0 67%, 8% 50%, 28% 47%, 39% 25%, 86% 24%, 95% 40%, 99% 68%, 98% 86%, 2% 86%' },
] as const

export const vehicleColors = [
  { id: 'canyon-red', name: 'Canyon Red', hex: '#e45955' },
  { id: 'prairie-gold', name: 'Prairie Gold', hex: '#efb850' },
  { id: 'lake-blue', name: 'Lake Blue', hex: '#50aaff' },
  { id: 'pine-green', name: 'Pine Green', hex: '#55bd91' },
  { id: 'plum', name: 'Plum', hex: '#ba8ae7' },
  { id: 'silver', name: 'Silver', hex: '#d5dfe9' },
] as const

type VehicleId = typeof vehicles[number]['id']
type ColorId = typeof vehicleColors[number]['id']
export type LearnerProfile = {
  firstName: string
  lastName: string
  vehicle: { id: VehicleId; color: ColorId } | null
}

export const nameLimit = 60
export const blankProfile: LearnerProfile = { firstName: '', lastName: '', vehicle: null }

export function normalizeProfile(profile: LearnerProfile): LearnerProfile | undefined {
  const firstName = profile.firstName.trim()
  const lastName = profile.lastName.trim()
  return firstName || lastName || profile.vehicle ? { ...profile, firstName, lastName } : undefined
}

export function validProfile(value: unknown): boolean {
  if (value === undefined) return true
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  const profile = value as Record<string, unknown>
  if (![profile.firstName, profile.lastName].every(name => typeof name === 'string' && name.length <= nameLimit && name === name.trim())) return false
  if (profile.vehicle === null) return true
  if (!profile.vehicle || typeof profile.vehicle !== 'object' || Array.isArray(profile.vehicle)) return false
  const vehicle = profile.vehicle as Record<string, unknown>
  return vehicles.some(entry => entry.id === vehicle.id) && vehicleColors.some(entry => entry.id === vehicle.color)
}
