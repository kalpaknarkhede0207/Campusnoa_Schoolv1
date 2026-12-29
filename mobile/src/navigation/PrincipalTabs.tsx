import React, { useCallback } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../lib/auth';
import { COLORS } from '../theme';
import { DrawerProvider } from '../components/AppDrawer';
import { ModuleEntry, PRINCIPAL_MODULES } from './moduleRegistry';
import { ModuleListScreen } from '../screens/shared/ModuleListScreen';
import { PrincipalHomeScreen } from '../screens/principal/PrincipalHomeScreen';
import { PrincipalStudentsScreen } from '../screens/principal/PrincipalStudentsScreen';
import { PrincipalAttendanceScreen } from '../screens/principal/PrincipalAttendanceScreen';
import { PrincipalFeesScreen } from '../screens/principal/PrincipalFeesScreen';
import { PrincipalMoreScreen } from '../screens/principal/PrincipalMoreScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function PrincipalTabBar() {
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
            Home: ['home', 'home-outline'],
            Students: ['people', 'people-outline'],
            Attendance: ['calendar', 'calendar-outline'],
            Fees: ['card', 'card-outline'],
            More: ['ellipsis-horizontal', 'ellipsis-horizontal-outline'],
          };
          const [on, off] = map[route.name] || ['ellipse', 'ellipse-outline'];
          return <Ionicons name={focused ? on : off} size={size - 1} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={PrincipalHomeScreen} />
      {isModuleEnabled('students') && (
        <Tab.Screen name="Students" component={PrincipalStudentsScreen} />
      )}
      {isModuleEnabled('attendance') && (
        <Tab.Screen name="Attendance" component={PrincipalAttendanceScreen} />
      )}
      {isModuleEnabled('fees') && (
        <Tab.Screen name="Fees" component={PrincipalFeesScreen} />
      )}
      <Tab.Screen name="More" component={PrincipalMoreScreen} />
    </Tab.Navigator>
  );
}

function PrincipalDrawerHost() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const navigation = useNavigation<any>();

  const handleNavigateModule = useCallback(
    (entry: ModuleEntry) => {
      if (entry.tabName) {
        navigation.navigate('PrincipalMain', { screen: entry.tabName });
      } else {
        navigation.navigate('ModuleDetail', { module: entry });
      }
    },
    [navigation]
  );

  return (
    <DrawerProvider
      modules={PRINCIPAL_MODULES}
      onNavigateModule={handleNavigateModule}
      roleLabel="Principal / Admin"
    >
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="PrincipalMain" component={PrincipalTabBar} />
        <Stack.Screen name="ModuleDetail" component={ModuleListScreen as React.ComponentType<object>} />
      </Stack.Navigator>
    </DrawerProvider>
  );
}

export function PrincipalTabs() {
  return <PrincipalDrawerHost />;
}
