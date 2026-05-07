export const fonts = {
  displayBold:   'Fraunces_700Bold',
  displayItalic: 'Fraunces_700Bold_Italic',
  displayLight:  'Fraunces_300Light',
  displayRegularItalic: 'Fraunces_400Regular_Italic',

  body:        'PlusJakartaSans_400Regular',
  bodyMedium:  'PlusJakartaSans_500Medium',
  bodySemi:    'PlusJakartaSans_600SemiBold',
  bodyBold:    'PlusJakartaSans_700Bold',

  mono:        'JetBrainsMono_400Regular',
  monoMedium:  'JetBrainsMono_500Medium',
}

export const type = {
  hero:        { fontFamily: fonts.displayBold, fontSize: 42, lineHeight: 46, letterSpacing: -1.2 },
  heroItalic:  { fontFamily: fonts.displayItalic, fontSize: 42, lineHeight: 46, letterSpacing: -1.2 },
  display:     { fontFamily: fonts.displayBold, fontSize: 28, lineHeight: 32, letterSpacing: -0.6 },
  displaySm:   { fontFamily: fonts.displayBold, fontSize: 22, lineHeight: 26, letterSpacing: -0.4 },
  bodyLg:      { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 },
  body:        { fontFamily: fonts.body, fontSize: 15, lineHeight: 22 },
  bodySemi:    { fontFamily: fonts.bodySemi, fontSize: 15, lineHeight: 22 },
  bodySm:      { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  label:       { fontFamily: fonts.bodySemi, fontSize: 13, lineHeight: 16, letterSpacing: 0.2 },
  caption:     { fontFamily: fonts.body, fontSize: 11, lineHeight: 14, letterSpacing: 0.3 },
  metaMono:    { fontFamily: fonts.mono, fontSize: 12, lineHeight: 16, letterSpacing: -0.2 },
  quote:       { fontFamily: fonts.displayRegularItalic, fontSize: 15, lineHeight: 22 },
}
