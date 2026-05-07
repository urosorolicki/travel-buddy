export type TravelStyle =
  | 'Culture' | 'Foodie' | 'Budget' | 'Party'
  | 'Nature' | 'Luxury' | 'Adventure' | 'Wellness'

export type Traveler = {
  id: string
  name: string
  age: number
  nationality: string
  photoUrl: string
  destination: {
    neighborhood: string
    city: string
    country: string
  }
  dates: { start: string; end: string }
  styles: TravelStyle[]
  languages: string[]
  bio: string
  verified: boolean
  femaleOnly: boolean
  gender: 'female' | 'male' | 'nonbinary'
}

export type UserProfile = {
  id: string
  name: string
  age: number
  gender: 'female' | 'male' | 'nonbinary'
  photoUrl: string
  destination: {
    neighborhood: string
    city: string
    country: string
  }
  dates: { start: string; end: string }
  styles: TravelStyle[]
  languages: string[]
  bio: string
  verified: boolean
  femaleOnly: boolean
}

export type Profile = {
  id: string
  name: string
  age: number | null
  gender: 'female' | 'male' | 'nonbinary' | null
  nationality: string
  photo_url: string | null
  bio: string
  styles: TravelStyle[]
  languages: string[]
  destination_neighborhood: string
  destination_city: string
  destination_country: string
  date_start: string | null
  date_end: string | null
  verified: boolean
  female_only: boolean
  onboarding_complete: boolean
  push_token: string | null
}

export type AppState = {
  travelers: Traveler[]
  matches: Traveler[]
  passed: string[]
  currentUser: UserProfile
  filters: { femaleOnly: boolean }
  pendingMatch: Traveler | null
}

export type AppAction =
  | { type: 'SWIPE_RIGHT'; traveler: Traveler }
  | { type: 'SWIPE_LEFT'; travelerId: string }
  | { type: 'RESET_DECK' }
  | { type: 'TOGGLE_FEMALE_ONLY' }
  | { type: 'UPDATE_PROFILE'; profile: Partial<UserProfile> }
  | { type: 'CLEAR_PENDING_MATCH' }
