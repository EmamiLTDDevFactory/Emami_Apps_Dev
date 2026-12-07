import { Suspense } from 'react';
import PlantMapScreen from '@/components/admin/PlantMapScreen';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PlantMapScreen />
    </Suspense>
  );
}
