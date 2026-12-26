import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../lib/auth';
import { COLORS } from '../theme';
import { ParentHomeScreen } from '../screens/parent/ParentHomeScreen';
import { ParentUpdatesScreen } from '../screens/parent/ParentUpdatesScreen';
import { ParentFeesScreen } from '../screens/parent/ParentFeesScreen';
import { ParentPhotosScreen } from '../screens/parent/ParentPhotosScreen';
import { ParentMoreScreen } from '../screens/parent/ParentMoreScreen';

const Tab = createBottomTabNavigator();

export function ParentTabs() {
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
