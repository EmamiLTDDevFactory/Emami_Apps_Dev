import { Suspense } from 'react';
import DescRulesScreen from '@/components/admin/DescRulesScreen';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <DescRulesScreen />
    </Suspense>
  );
}
