import { Suspense } from 'react';
import BomDetails from '@/components/bom/BomDetails';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <BomDetails />
    </Suspense>
  );
}
