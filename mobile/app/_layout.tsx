import { Sentry } from "@/shared/lib/initMobileSentry";
import "react-native-gesture-handler";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { isDimColorScheme, resolvePageBackground } from "@izibuy/design-tokens";
import { DarkTheme, DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Stack, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import "react-native-reanimated";

import { AddressPromptHost } from "@/features/address-prompt/ui/AddressPromptHost";
import { RaffleBrandIntroOverlay } from "@/features/raffle-brand-intro/ui/RaffleBrandIntroOverlay";
import { createAppQueryClient } from "@/shared/api";
import {
  COLD_START_SPLASH_MAX_WAIT_MS,
  prepareColdStartSplash,
  releaseColdStartSplash,
} from "@/shared/model/coldStartSplashGate";
import { isExpoGoRuntime } from "@/shared/lib/isExpoGo";
import { useMobilePlausiblePageviews } from "@/shared/lib/useMobilePlausiblePageviews";
import { AppProviders } from "@/shared/providers/AppProviders";
import { useAppThemeSettings } from "@/shared/theme/AppThemeProvider";

export { ErrorBoundary } from "expo-router";

prepareColdStartSplash();
if (!isExpoGoRuntime()) {
  SplashScreen.setOptions({ fade: true, duration: 300 });
}

function RootLayout() {
  const [queryClient] = useState(() => createAppQueryClient());
  const [loaded, error] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
    Intro: require("../assets/fonts/IntroDemo-BlackCAPS.otf"),
  });

  useEffect(() => {
    if (error) {
      // Иначе ErrorBoundary отрисуется под сплэшем и экран останется пустым.
      releaseColdStartSplash();
      throw error;
    }
  }, [error]);

  if (!loaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppProviders queryClient={queryClient}>
        <RootLayoutNav />
      </AppProviders>
    </GestureHandlerRootView>
  );
}

function RootLayoutNav() {
  const { colorScheme, theme } = useAppThemeSettings();
  const pathname = usePathname();
  useMobilePlausiblePageviews();

  // Deep link / auth / другие вкладки: прячем сплэш сразу. На "/" — гейт главной.
  useEffect(() => {
    if (pathname !== "/") {
      releaseColdStartSplash();
    }
  }, [pathname]);

  // Страховка: сплэш не держится дольше лимита ни при каком сценарии
  // (упавший запрос, офлайн, экран без гейта).
  useEffect(() => {
    const timer = setTimeout(releaseColdStartSplash, COLD_START_SPLASH_MAX_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);
  const pageBackground = resolvePageBackground(colorScheme, theme);
  const navigationTheme = isDimColorScheme(colorScheme)
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: pageBackground,
          card: theme.colors.surface,
          text: theme.colors.text,
          border: theme.colors.border,
          primary: theme.colors.action,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: pageBackground,
          card: theme.colors.surface,
          text: theme.colors.text,
          border: theme.colors.border,
          primary: theme.colors.action,
        },
      };

  return (
    <ThemeProvider value={navigationTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="product/[id]" />
        <Stack.Screen name="orders/[id]" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="notifications/index" />
        <Stack.Screen name="catalog-browser" />
        <Stack.Screen name="create-product" />
        <Stack.Screen name="edit-product/[id]" />
        <Stack.Screen name="user/[id]" />
        <Stack.Screen name="user/[id]/edit" />
        <Stack.Screen name="seller/[userId]" />
        <Stack.Screen name="legal/privacy" />
        <Stack.Screen name="legal/terms" />
        <Stack.Screen name="legal/listing" />
        <Stack.Screen name="legal/offer" />
        <Stack.Screen name="legal/ranking" />
        <Stack.Screen name="faq" />
      </Stack>
      <AddressPromptHost />
      <RaffleBrandIntroOverlay />
    </ThemeProvider>
  );
}

export default Sentry.wrap(RootLayout);
