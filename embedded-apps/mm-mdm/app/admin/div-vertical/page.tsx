import { Suspense } from 'react';
import DivVerticalScreen from '@/components/admin/DivVerticalScreen';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <DivVerticalScreen />
    </Suspense>
  );
}
