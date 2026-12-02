import { Suspense } from 'react';
import VertSorgScreen from '@/components/admin/VertSorgScreen';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <VertSorgScreen />
    </Suspense>
  );
}
