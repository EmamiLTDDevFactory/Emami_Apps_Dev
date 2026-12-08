import { Suspense } from 'react';
import ViewFieldsScreen from '@/components/admin/ViewFieldsScreen';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ViewFieldsScreen />
    </Suspense>
  );
}
