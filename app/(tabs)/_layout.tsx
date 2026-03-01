import { Tabs } from 'expo-router';
import { View, Text } from 'react-native';
import { ErrorBoundary } from '../../components/ErrorBoundary';

function TabBarLabel({ title }: { title: string }) {
  return (
    <Text
      style={{
        fontSize: 11,
        color: '#e5e7eb',
      }}
    >
      {title}
    </Text>
  );
}

export default function TabsLayout() {
  return (
    <ErrorBoundary>
      <Tabs
        screenOptions={{
          headerStyle: {
            backgroundColor: '#0b0b16',
          },
          headerTintColor: '#f9fafb',
          headerTitleAlign: 'center',
          headerTitle: 'SwipeFi',
          tabBarStyle: {
            backgroundColor: '#050510',
            borderTopColor: '#111827',
          },
          tabBarActiveTintColor: '#a855f7',
          tabBarInactiveTintColor: '#6b7280',
          tabBarLabelStyle: {
            fontSize: 11,
          },
          tabBarShowLabel: true,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarLabel: () => <TabBarLabel title="Home" />,
          }}
        />
        <Tabs.Screen
          name="dashboard"
          options={{
            title: 'Dashboard',
            tabBarLabel: () => <TabBarLabel title="Dashboard" />,
          }}
        />
        <Tabs.Screen
          name="swipe"
          options={{
            title: 'Swipe',
            tabBarLabel: () => <TabBarLabel title="Swipe" />,
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Profile',
            tabBarLabel: () => <TabBarLabel title="Profile" />,
          }}
        />
      </Tabs>
    </ErrorBoundary>
  );
}

