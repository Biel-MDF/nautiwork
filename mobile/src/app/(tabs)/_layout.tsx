import { Tabs } from "expo-router/tabs";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { c } from "@/theme";

type Icon = keyof typeof Ionicons.glyphMap;
function icon(on: Icon, off: Icon) {
  return function TabIcon({ color, focused }: { color: unknown; focused: boolean }) {
    return <Ionicons name={focused ? on : off} size={24} color={String(color)} />;
  };
}

export default function TabsLayout() {
  const { me } = useAuth();
  const insets = useSafeAreaInsets();
  const unread = me?.unread ?? 0;
  return (
    <Tabs
      screenListeners={{ tabPress: () => { if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {}); } }}
      screenOptions={{
        headerStyle: { backgroundColor: c.surface }, headerTintColor: c.text, headerTitleStyle: { fontWeight: "700" }, headerShadowVisible: false,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line, height: 66 + insets.bottom, paddingTop: 6, paddingBottom: insets.bottom + 10 },
        tabBarHideOnKeyboard: true, tabBarActiveTintColor: c.tide, tabBarInactiveTintColor: c.faint, tabBarLabelStyle: { fontSize: 11, fontWeight: "600", lineHeight: 15, minHeight: 15 }, tabBarItemStyle: { height: 54 },
      }}>
      <Tabs.Screen name="index" options={{ title: "Vagas", headerShown: false, tabBarIcon: icon("briefcase", "briefcase-outline") }} />
      <Tabs.Screen name="applications" options={{ title: "Candidaturas", tabBarIcon: icon("paper-plane", "paper-plane-outline") }} />
      <Tabs.Screen name="notifications" options={{ title: "Avisos", tabBarIcon: icon("notifications", "notifications-outline"),
        tabBarBadge: unread > 0 ? (unread > 9 ? "9+" : unread) : undefined, tabBarBadgeStyle: { backgroundColor: c.coral, color: c.onAccent } }} />
      <Tabs.Screen name="account" options={{ title: "Conta", tabBarIcon: icon("person-circle", "person-circle-outline") }} />
    </Tabs>
  );
}
