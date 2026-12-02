import { Suspense } from 'react';
import VsorgDcScreen from '@/components/admin/VsorgDcScreen';
import BvMapTabs from '@/components/admin/BvMapTabs';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <BvMapTabs active="dc" />
      <VsorgDcScreen />
    </Suspense>
  );
}
