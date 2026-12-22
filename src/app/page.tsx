import { GalleryScreen } from '@/features/gallery';
import { loadWorks } from '@/shared/content';

export default function Home() {
  return <GalleryScreen content={loadWorks()} />;
}
