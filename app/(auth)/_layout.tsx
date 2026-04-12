import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import RetroShell from '@/components/RetroShell';

export default function AuthLayout() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#C53030' }}>
      <RetroShell>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F7FAFC' } }} />
      </RetroShell>
    </SafeAreaView>
  );
}
