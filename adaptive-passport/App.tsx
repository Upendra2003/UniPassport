import "react-native-url-polyfill/auto";
import { registerRootComponent } from "expo";
import React, { useEffect } from "react";
import { Platform, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { useAuthStore } from "./stores/authStore";
import { usePassportStore } from "./stores/passportStore";
import { notificationService } from "./services/notificationService";
import { ErrorBoundary } from "./components/ErrorBoundary";

import RegisterScreen       from "./app/(auth)/register";
import LoginScreen          from "./app/(auth)/login";
import FaceCaptureScreen    from "./app/(auth)/face-capture";
import FingerprintScreen    from "./app/(auth)/fingerprint";
import HomeScreen           from "./app/(main)/home";
import PassportScreen       from "./app/(main)/passport";
import VisaListScreen       from "./app/(main)/visa/index";
import ApplyVisaScreen      from "./app/(main)/visa/apply";
import VisaDetailScreen     from "./app/(main)/visa/detail";
import GTCSScreen           from "./app/(main)/gtcs";
import BorderModeScreen     from "./app/(main)/border";
import ProfileScreen        from "./app/(main)/profile";
import NotificationsScreen  from "./app/(main)/notifications";

export type RootStackParamList = {
  Register:      undefined;
  Login:         undefined;
  FaceCapture:   undefined;
  Fingerprint:   undefined;
  Home:          undefined;
  Passport:      undefined;
  VisaList:      undefined;
  ApplyVisa:     undefined;
  VisaDetail:    { visaId: string };
  GTCS:          undefined;
  Border:        { countryCode?: string; countryLabel?: string };
  Profile:       undefined;
  Notifications: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const queryClient = new QueryClient();

// Push token registration — skipped in Expo Go (SDK 53+ removed remote notif support)
async function registerPushToken() {
  try {
    const Constants = require("expo-constants").default;
    // Expo Go returns appOwnership === 'expo'; skip there to avoid the SDK warning
    if (Constants.appOwnership === "expo") return;

    const Notifications = require("expo-notifications");
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== "granted") return;

    const tokenData = await Notifications.getExpoPushTokenAsync();
    const token = tokenData?.data;
    if (token) {
      await notificationService.savePushToken(token).catch(() => {});
    }
  } catch {
    // expo-notifications not installed, or running in Expo Go
  }
}

function RootNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, animation: "slide_from_right" }}
      initialRouteName={isAuthenticated ? "Home" : "Register"}
    >
      <Stack.Screen name="Register"      component={RegisterScreen} />
      <Stack.Screen name="Login"         component={LoginScreen} />
      <Stack.Screen name="FaceCapture"   component={FaceCaptureScreen} />
      <Stack.Screen name="Fingerprint"   component={FingerprintScreen} />
      <Stack.Screen name="Home"          component={HomeScreen} />
      <Stack.Screen name="Passport"      component={PassportScreen} />
      <Stack.Screen name="VisaList"      component={VisaListScreen} />
      <Stack.Screen name="ApplyVisa"     component={ApplyVisaScreen} />
      <Stack.Screen name="VisaDetail"    component={VisaDetailScreen} />
      <Stack.Screen name="GTCS"          component={GTCSScreen} />
      <Stack.Screen name="Border"        component={BorderModeScreen} options={{ animation: "fade" }} />
      <Stack.Screen name="Profile"       component={ProfileScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
    </Stack.Navigator>
  );
}

export default function App() {
  const hydrate     = useAuthStore((s) => s.hydrate);
  const isHydrated  = useAuthStore((s) => s.isHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const loadProfilePhoto = usePassportStore((s) => s.loadProfilePhoto);

  useEffect(() => {
    hydrate();
    loadProfilePhoto();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      registerPushToken();
    }
  }, [isAuthenticated]);

  if (!isHydrated) return <View style={{ flex: 1, backgroundColor: "#F5F7FA" }} />;

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <QueryClientProvider client={queryClient}>
          <NavigationContainer>
            <RootNavigator />
          </NavigationContainer>
        </QueryClientProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}

registerRootComponent(App);
