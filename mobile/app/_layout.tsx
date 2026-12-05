import { Stack } from 'expo-router'
import { useAuth } from '../hooks/useAuth'

export default function RootLayout() {
  const { user, loading } = useAuth()

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#fff' },
        headerTintColor: '#102a43',
        headerTitleStyle: { fontWeight: '600' },
      }}
    >
      {loading ? null : user ? (
        <>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </>
      ) : (
        <>
          <Stack.Screen name="login" options={{ title: 'Sign In' }} />
          <Stack.Screen name="signup" options={{ title: 'Sign Up' }} />
        </>
      )}
    </Stack>
  )
}