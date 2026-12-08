import { Suspense } from 'react';
import VertSorgScreen from '@/components/admin/VertSorgScreen';
import BvMapTabs from '@/components/admin/BvMapTabs';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <BvMapTabs active="sorg" />
      <VertSorgScreen />
    </Suspense>
  );
}
