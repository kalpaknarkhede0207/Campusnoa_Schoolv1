import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/lib/auth';
import { LoadingScreen } from './src/components/ui';
import { LoginScreen } from './src/screens/LoginScreen';
import { PrincipalTabs } from './src/navigation/PrincipalTabs';
import { TeacherTabs } from './src/navigation/TeacherTabs';
import { ParentTabs } from './src/navigation/ParentTabs';

function RootRouter() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <LoginScreen />;

  return (
    <NavigationContainer>
      {user.role === 'TEACHER' ? (
        <TeacherTabs />
      ) : user.role === 'PARENT' ? (
        <ParentTabs />
      ) : (
        <PrincipalTabs />
      )}
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <RootRouter />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
