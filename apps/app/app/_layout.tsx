import '../global.css';
import { QueryClientProvider } from '@tanstack/react-query';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { MockViewerSync } from '../src/api/mock/MockViewerSync';
import { queryClient } from '../src/api/queryClient';
import { AuthProvider } from '../src/auth';
import { ThemeProvider as AppThemeProvider, useScheme } from '../src/theme';
import { ToastHost } from '../src/ui/Toast';

// The app paints its own page colour under every screen, following the theme,
// so the stack must let it through instead of its default grey.
const navTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: 'transparent' } };

function Root() {
  const scheme = useScheme();
  return (
    <ThemeProvider value={navTheme}>
      <View className="flex-1 flex-col bg-ground font-sans">
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false }} />
        <ToastHost />
      </View>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClient}>
        <AppThemeProvider>
          <MockViewerSync />
          <Root />
        </AppThemeProvider>
      </QueryClientProvider>
    </AuthProvider>
  );
}
