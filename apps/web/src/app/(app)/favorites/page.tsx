import type { Metadata } from 'next';

import { FavoritesContent } from '~/features/favorites/components/FavoritesContent.tsx';

export const metadata: Metadata = {
  title: 'Your Favorites',
  description: 'Browse and manage your saved accommodations',
};

export default function FavoritesPage() {
  return <FavoritesContent />;
}
