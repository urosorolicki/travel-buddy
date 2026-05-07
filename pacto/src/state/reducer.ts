import { AppState, AppAction } from '../types'
import { mockTravelers } from '../data/mockTravelers'

export const initialState: AppState = {
  travelers: mockTravelers,
  matches: [],
  passed: [],
  currentUser: {
    id: 'me',
    name: 'Alex',
    age: 28,
    gender: 'female',
    photoUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600&q=80',
    destination: { neighborhood: 'Alfama', city: 'Lisbon', country: 'Portugal' },
    dates: { start: '2025-06-10', end: '2025-06-20' },
    styles: ['Culture', 'Foodie'],
    languages: ['English', 'Spanish'],
    bio: 'Looking for a travel buddy who appreciates long dinners and short queues.',
    verified: true,
    femaleOnly: false,
  },
  filters: { femaleOnly: false },
  pendingMatch: null,
}

export function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SWIPE_RIGHT': {
      const remaining = state.travelers.filter(t => t.id !== action.traveler.id)
      return {
        ...state,
        travelers: remaining,
        matches: [action.traveler, ...state.matches],
        pendingMatch: action.traveler,
      }
    }
    case 'SWIPE_LEFT': {
      return {
        ...state,
        travelers: state.travelers.filter(t => t.id !== action.travelerId),
        passed: [...state.passed, action.travelerId],
      }
    }
    case 'RESET_DECK': {
      return {
        ...state,
        travelers: mockTravelers,
        passed: [],
        pendingMatch: null,
      }
    }
    case 'TOGGLE_FEMALE_ONLY': {
      return {
        ...state,
        filters: { femaleOnly: !state.filters.femaleOnly },
      }
    }
    case 'UPDATE_PROFILE': {
      return {
        ...state,
        currentUser: { ...state.currentUser, ...action.profile },
      }
    }
    case 'CLEAR_PENDING_MATCH': {
      return { ...state, pendingMatch: null }
    }
    default:
      return state
  }
}
