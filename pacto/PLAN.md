# Pacto — Architecture Plan

## Overview
Pacto is a React Native Expo app (managed workflow) for solo travelers to find travel buddies. It uses Tinder-style swipe mechanics with a strong editorial design system rooted in warm Mediterranean tones.

## Tech Stack
- Expo SDK 54 (managed), TypeScript strict
- react-native-reanimated v4 (new arch compatible)
- react-native-gesture-handler v2
- @react-navigation/bottom-tabs with a fully custom tab bar
- expo-linear-gradient for photo overlays
- react-native-confetti-cannon for match moment
- Google Fonts: Fraunces, Plus Jakarta Sans, JetBrains Mono

## File Tree
```
pacto/
├── App.tsx                      # Font loading, GestureHandlerRootView, AppProvider
├── PLAN.md
├── DECISIONS.md
├── src/
│   ├── theme/
│   │   ├── colors.ts            # All color tokens
│   │   ├── typography.ts        # Font families + type scale
│   │   ├── spacing.ts           # Space, radius, shadow tokens
│   │   └── index.ts             # Re-exports
│   ├── components/
│   │   ├── TravelerCard.tsx     # The swipeable card with stamps + gesture logic
│   │   ├── SwipeButtons.tsx     # Pass / Buddy / Super action row
│   │   ├── StyleTag.tsx         # Travel style chip (active/inactive)
│   │   ├── DestinationPill.tsx  # "Alfama, Lisbon" terracotta pill
│   │   ├── MatchOverlay.tsx     # Full-screen match modal with confetti
│   │   ├── FemaleOnlyToggle.tsx # Shield toggle for Women Only Mode
│   │   └── VerifiedBadge.tsx   # Terracotta circle with check
│   ├── screens/
│   │   ├── DiscoverScreen.tsx   # Card deck + header + button layout
│   │   ├── MatchesScreen.tsx    # List of pacts (matches)
│   │   ├── ChatScreen.tsx       # Static conversation stub
│   │   └── ProfileScreen.tsx    # User profile, trip details, safety
│   ├── navigation/
│   │   ├── BottomTabBar.tsx     # Custom tab bar, not default RN
│   │   └── RootNavigator.tsx    # NavigationContainer + Tab.Navigator
│   ├── state/
│   │   ├── AppContext.tsx        # Context + useApp() hook
│   │   └── reducer.ts           # Pure reducer + initialState
│   ├── data/
│   │   └── mockTravelers.ts     # 10 realistic traveler profiles
│   ├── utils/
│   │   └── dates.ts             # formatDateRange, nightsBetween
│   └── types/
│       └── index.ts             # Traveler, UserProfile, AppState, AppAction
```

## Component Boundaries

### TravelerCard
Owns all gesture and animation logic. Takes `nextCardProgress` as a SharedValue prop so DiscoverScreen can animate the back card based on drag state. Renders:
- Full-bleed photo with LinearGradient overlay
- Name + VerifiedBadge overlaid bottom-left of photo
- DestinationPill overlaid above photo bottom edge
- BUDDY! and PASS stamps (opacity driven by translateX)
- Date row, style tags, bio below photo

### DiscoverScreen
Owns the card stack (top 2 cards), action buttons, and MatchOverlay trigger. Delegates swipe logic to TravelerCard; responds to swipe events via callbacks.

### AppContext / reducer
Single source of truth. Deck is `travelers[]`; every right-swipe is treated as a match (v1). `pendingMatch` drives MatchOverlay. `filters.femaleOnly` filters the deck in DiscoverScreen.

## State Shape
```ts
type AppState = {
  travelers: Traveler[]      // remaining deck
  matches: Traveler[]        // all right-swiped
  passed: string[]           // all left-swiped ids
  currentUser: UserProfile
  filters: { femaleOnly: boolean }
  pendingMatch: Traveler | null  // triggers MatchOverlay
}
```

## Animation Philosophy
- All animations use react-native-reanimated v4 hooks (useSharedValue, useAnimatedStyle, withSpring, withTiming)
- Springs are tuned for weight, not bounce: damping 16–18, stiffness 120–180
- No Animated API from React Native core
- Button press-in: scale 0.92, spring damping 18 stiffness 300
- Button press-out: scale 1.0, spring damping 14 stiffness 200
- Card fly-off: spring damping 18 stiffness 120 to ±1.5x screen width
- Card snap-back: spring damping 16 stiffness 180 to origin
