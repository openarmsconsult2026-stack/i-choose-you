import { useRouter } from 'expo-router';
import MentorGreeting from '@/components/MentorGreeting';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <MentorGreeting
      onComplete={() => router.replace('/(auth)/sign-in' as any)}
    />
  );
}
