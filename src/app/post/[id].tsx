import { Redirect, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/context/AuthContext';

/**
 * Landing point for shared links (https://www.moodflik.com/post/<id>). Members go straight to the
 * post; everyone else is sent to the welcome page to sign up.
 */
export default function SharedPost() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { status } = useAuth();
  if (status === 'loading') return null;
  if (status === 'signedIn' && id) return <Redirect href={`/comments?postId=${id}`} />;
  return <Redirect href="/" />;
}
