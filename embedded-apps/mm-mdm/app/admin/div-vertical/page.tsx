import { Suspense } from 'react';
import DivVerticalScreen from '@/components/admin/DivVerticalScreen';
import BvMapTabs from '@/components/admin/BvMapTabs';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <BvMapTabs active="div" />
      <DivVerticalScreen />
    </Suspense>
  );
}
