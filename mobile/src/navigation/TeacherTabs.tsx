import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../lib/auth';
import { COLORS } from '../theme';
import { TeacherHomeScreen } from '../screens/teacher/TeacherHomeScreen';
import { TeacherAttendanceScreen } from '../screens/teacher/TeacherAttendanceScreen';
import { TeacherStudentsScreen } from '../screens/teacher/TeacherStudentsScreen';
import { TeacherPhotosScreen } from '../screens/teacher/TeacherPhotosScreen';
import { TeacherMoreScreen } from '../screens/teacher/TeacherMoreScreen';

const Tab = createBottomTabNavigator();

export function TeacherTabs() {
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
            Classes: ['home', 'home-outline'],
            Attendance: ['calendar', 'calendar-outline'],
            Students: ['people', 'people-outline'],
            Photos: ['camera', 'camera-outline'],
            More: ['ellipsis-horizontal', 'ellipsis-horizontal-outline'],
          };
          const [on, off] = map[route.name] || ['ellipse', 'ellipse-outline'];
          return <Ionicons name={focused ? on : off} size={size - 1} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Classes" component={TeacherHomeScreen} />
      {isModuleEnabled('attendance', 'TEACHER') && (
        <Tab.Screen name="Attendance" component={TeacherAttendanceScreen} />
      )}
      <Tab.Screen name="Students" component={TeacherStudentsScreen} />
      {isModuleEnabled('eventPhotos', 'TEACHER') && (
        <Tab.Screen name="Photos" component={TeacherPhotosScreen} />
      )}
      <Tab.Screen name="More" component={TeacherMoreScreen} />
    </Tab.Navigator>
  );
}
