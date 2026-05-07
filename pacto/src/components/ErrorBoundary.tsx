import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { colors, type, space, radius } from '../theme'

type Props = { children: React.ReactNode }
type State = { hasError: boolean; error: Error | null }

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <View style={s.container}>
        <Text style={s.title}>Something went wrong.</Text>
        <Text style={s.subtitle}>The app ran into an unexpected error.</Text>
        {__DEV__ && this.state.error && (
          <Text style={s.detail}>{this.state.error.message}</Text>
        )}
        <TouchableOpacity
          style={s.btn}
          onPress={() => this.setState({ hasError: false, error: null })}
          activeOpacity={0.85}
        >
          <Text style={s.btnText}>Try again</Text>
        </TouchableOpacity>
      </View>
    )
  }
}

const s = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: colors.cream,
    alignItems: 'center', justifyContent: 'center', padding: space.xxl,
  },
  title: {
    fontFamily: 'Fraunces_700Bold_Italic', fontSize: 28,
    letterSpacing: -0.8, color: colors.ink, marginBottom: space.md, textAlign: 'center',
  },
  subtitle: { ...type.body, color: colors.stone, textAlign: 'center', marginBottom: space.lg },
  detail: {
    ...type.bodySm, color: colors.stoneSoft, textAlign: 'center',
    marginBottom: space.xl, fontFamily: 'JetBrainsMono_400Regular',
    backgroundColor: colors.white, borderRadius: radius.md, padding: space.md,
  },
  btn: {
    backgroundColor: colors.terracotta, borderRadius: 999,
    paddingHorizontal: space.xxl, paddingVertical: space.md,
  },
  btnText: { fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 15, color: colors.white },
})
