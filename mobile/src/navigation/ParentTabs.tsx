import React, { useCallback } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../lib/auth';
import { COLORS } from '../theme';
import { DrawerProvider } from '../components/AppDrawer';
import { ModuleEntry, PARENT_MODULES } from './moduleRegistry';
import { ModuleListScreen } from '../screens/shared/ModuleListScreen';
import { ParentHomeScreen } from '../screens/parent/ParentHomeScreen';
import { ParentUpdatesScreen } from '../screens/parent/ParentUpdatesScreen';
import { ParentFeesScreen } from '../screens/parent/ParentFeesScreen';
import { ParentPhotosScreen } from '../screens/parent/ParentPhotosScreen';
import { ParentMoreScreen } from '../screens/parent/ParentMoreScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function ParentTabBar() {
  const { isModuleEnabled, brand } = useAuth();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: brand.blue,
        tabBarInactiveTintColor: COLORS.tabInactive,
        tabBarStyle: {
          backgroundColor: COLORS.tabBarBg,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          paddingTop: 6,
          height: 64,
        },
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '600', marginBottom: 4 },
        tabBarIcon: ({ color, size, focused }) => {
          const map: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
            'My Child': ['home', 'home-outline'],
            Updates: ['book', 'book-outline'],
            Fees: ['card', 'card-outline'],
            Photos: ['camera', 'camera-outline'],
            More: ['ellipsis-horizontal', 'ellipsis-horizontal-outline'],
          };
          const [on, off] = map[route.name] || ['ellipse', 'ellipse-outline'];
          return <Ionicons name={focused ? on : off} size={size - 1} color={color} />;
        },
      })}
    >
      <Tab.Screen name="My Child" component={ParentHomeScreen} />
      {isModuleEnabled('academics', 'PARENT') && (
        <Tab.Screen name="Updates" component={ParentUpdatesScreen} />
      )}
      {isModuleEnabled('fees', 'PARENT') && (
        <Tab.Screen name="Fees" component={ParentFeesScreen} />
      )}
      {isModuleEnabled('eventPhotos', 'PARENT') && (
        <Tab.Screen name="Photos" component={ParentPhotosScreen} />
      )}
      <Tab.Screen name="More" component={ParentMoreScreen} />
    </Tab.Navigator>
  );
}

export function ParentTabs() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const navigation = useNavigation<any>();

  const handleNavigateModule = useCallback(
    (entry: ModuleEntry) => {
      if (entry.tabName) {
        navigation.navigate('ParentMain', { screen: entry.tabName });
      } else {
        navigation.navigate('ModuleDetail', { module: entry });
      }
    },
    [navigation]
  );

  return (
    <DrawerProvider
      modules={PARENT_MODULES}
      onNavigateModule={handleNavigateModule}
      roleLabel="Parent"
    >
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="ParentMain" component={ParentTabBar} />
        <Stack.Screen name="ModuleDetail" component={ModuleListScreen as React.ComponentType<object>} />
      </Stack.Navigator>
    </DrawerProvider>
  );
}
