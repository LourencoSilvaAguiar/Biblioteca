import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';

import { GREEN } from '@/components/crud-screen';

const icone = (emoji: string) => () => <Text style={{ fontSize: 22 }}>{emoji}</Text>;

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: GREEN,
          tabBarLabelStyle: { fontWeight: '700' },
        }}>
        <Tabs.Screen name="index" options={{ title: 'Alunos', tabBarIcon: icone('🎓') }} />
        <Tabs.Screen name="cardapio" options={{ title: 'Cardápio', tabBarIcon: icone('🍽️') }} />
      </Tabs>
    </>
  );
}
