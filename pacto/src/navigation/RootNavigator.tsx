import React, { useState } from 'react'
import { View, ActivityIndicator, StyleSheet } from 'react-native'
import { NavigationContainer } from '@react-navigation/native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { DiscoverScreen } from '../screens/DiscoverScreen'
import { MatchesScreen } from '../screens/MatchesScreen'
import { ChatScreen } from '../screens/ChatScreen'
import { ProfileScreen } from '../screens/ProfileScreen'
import { SettingsScreen } from '../screens/SettingsScreen'
import { LoginScreen } from '../screens/auth/LoginScreen'
import { RegisterScreen } from '../screens/auth/RegisterScreen'
import { OnboardingScreen } from '../screens/auth/OnboardingScreen'
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen'
import { CustomTabBar } from './BottomTabBar'
import { useAuth } from '../state/AuthContext'
import { colors } from '../theme'

const Tab = createBottomTabNavigator()
const PactsStack = createNativeStackNavigator()
const ProfileStack = createNativeStackNavigator()

function PactsNavigator() {
  return (
    <PactsStack.Navigator screenOptions={{ headerShown: false }}>
      <PactsStack.Screen name="MatchesList" component={MatchesScreen} />
      <PactsStack.Screen name="Chat" component={ChatScreen} />
    </PactsStack.Navigator>
  )
}

function ProfileNavigator() {
  return (
    <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
      <ProfileStack.Screen name="ProfileMain" component={ProfileScreen} />
      <ProfileStack.Screen name="Settings" component={SettingsScreen} />
    </ProfileStack.Navigator>
  )
}

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Discover" component={DiscoverScreen} />
      <Tab.Screen name="Pacts" component={PactsNavigator} />
      <Tab.Screen name="Profile" component={ProfileNavigator} />
    </Tab.Navigator>
  )
}

export function RootNavigator() {
  const { session, profile, loading } = useAuth()
  const [authScreen, setAuthScreen] = useState<'login' | 'register' | 'forgot'>('login')

  if (loading) {
    return (
      <View style={s.splash}>
        <ActivityIndicator size="large" color={colors.terracotta} />
      </View>
    )
  }

  if (!session) {
    return (
      <NavigationContainer>
        {authScreen === 'login' && (
          <LoginScreen
            onNavigateToRegister={() => setAuthScreen('register')}
            onNavigateToForgot={() => setAuthScreen('forgot')}
          />
        )}
        {authScreen === 'register' && (
          <RegisterScreen onNavigateToLogin={() => setAuthScreen('login')} />
        )}
        {authScreen === 'forgot' && (
          <ForgotPasswordScreen onBack={() => setAuthScreen('login')} />
        )}
      </NavigationContainer>
    )
  }

  if (!profile?.onboarding_complete) {
    return (
      <NavigationContainer>
        <OnboardingScreen />
      </NavigationContainer>
    )
  }

  return (
    <NavigationContainer>
      <MainTabs />
    </NavigationContainer>
  )
}

const s = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
