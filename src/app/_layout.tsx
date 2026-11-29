import "../../global.css";

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppProvider, useApp } from "@/context/app-context";
import { BlogSessionProvider } from "@/context/blog-session";
import { ThemeScheduleProvider } from "@/context/theme-schedule";
import { SiteFrame } from "@/components/site-frame";

function Navigation() {
  const { theme, colors } = useApp();
  const baseTheme = theme === "dark" ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      background: colors.background,
      card: colors.background,
      primary: colors.accent,
      text: colors.text,
      border: colors.border,
    },
  };
  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={theme === "dark" ? "light" : "dark"} />
      <SiteFrame>
        <Stack screenOptions={{ headerShown: false, animation: "fade", contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="question/[id]" />
        </Stack>
      </SiteFrame>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeScheduleProvider>
        <AppProvider>
          <BlogSessionProvider><Navigation /></BlogSessionProvider>
        </AppProvider>
      </ThemeScheduleProvider>
    </SafeAreaProvider>
  );
}
