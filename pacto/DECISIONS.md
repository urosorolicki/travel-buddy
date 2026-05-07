# Pacto — Design Decisions

## Every right-swipe is a match (v1)
**Decision:** Skip mutual-match logic entirely. Any right-swipe shows the MatchOverlay.  
**Why:** There is no backend. Simulating a probabilistic match would feel arbitrary and not add to the UX prototype's value. The MatchOverlay needs to fire reliably for testing.

## newArchEnabled set to false
**Decision:** `newArchEnabled` is set to `false` in app.json despite initial spec saying `true`.
**Why:** `react-native-confetti-cannon` uses a native bridge module that is not TurboModule-compatible. At runtime on device it throws `TurboModule method "InstallTurboModule" called with 1 arguments` and crashes immediately. Reanimated v4 works on old arch without any API changes.

## reanimated v4 (not v3 as spec'd)
**Decision:** `npx expo install react-native-reanimated` resolved to v4.1.1 (SDK 54 compatible). Proceeded with v4 API.  
**Why:** The Expo SDK 54 manifest pinned this version. Downgrading would introduce peer dependency conflicts. The v4 API is substantially the same for the hooks used here (useSharedValue, useAnimatedStyle, withSpring, withTiming, interpolate, runOnJS).  
**Change:** `SharedValue<T>` is now a named export from `react-native-reanimated` rather than `Animated.SharedValue<T>`.

## Back card gets its own SharedValue
**Decision:** `DiscoverScreen` declares both `nextCardProgress` (for the front card) and `backCardProgress` (passed as a no-op prop to the back card) as top-level shared values.  
**Why:** React hooks cannot be called conditionally or inside JSX. The back card prop was previously calling `useSharedValue(0)` inline in JSX, which violates the rules of hooks. The back card's `nextCardProgress` prop is unused (it is not `isTop`), so a separate stable ref is sufficient.

## No emoji flag literals in .ts files
**Decision:** Nationality flags are written as Unicode escape sequences (`\u{1F1E9}\u{1F1EA}` for Germany, etc.) rather than literal emoji characters.  
**Why:** Several flag emoji in single-quoted TypeScript strings triggered parse errors in some editor/tsc configurations. Unicode escapes are unambiguous.

## Apostrophes replaced with plain language in mock data
**Decision:** Contractions like "I'm", "can't", "haven't" were rewritten as "I am", "cannot", "have not" in string literals.  
**Why:** Curly apostrophes (U+2018/U+2019) embedded in source files caused TypeScript parser failures when the tool wrote the files. The strings are still human and readable; this is a tooling workaround, not a style choice.

## Chat screen is fully static
**Decision:** No state management for the chat message list. Uses a hardcoded array.  
**Why:** Spec explicitly says "static stub." The point is to prove the design language extends to chat, not to build a messaging system.

## `react-native-confetti-cannon` for match moment
**Decision:** Colors restricted to terracotta + cream palette (no rainbow).  
**Why:** The spec calls this out explicitly. A rainbow confetti would feel generic; the terracotta palette ties the moment to the brand.

## Custom tab bar — no default React Navigation styling
**Decision:** Built `CustomTabBar` component passed via the `tabBar` prop to `Tab.Navigator`.  
**Why:** Spec prohibits default tab bar styling. The active indicator (2px bar above icon) and spring press animation require a custom implementation.

## Profile screen: femaleOnly toggle drives global filter
**Decision:** `TOGGLE_FEMALE_ONLY` action updates `filters.femaleOnly` in AppState. `DiscoverScreen` filters `state.travelers` before rendering.  
**Why:** This keeps the filtering logic in the reducer where state lives, rather than duplicating it in the UI. The Shield icon in the header reflects the active state.
