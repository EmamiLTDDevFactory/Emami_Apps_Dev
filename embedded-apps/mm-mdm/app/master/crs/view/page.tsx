'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import CrsRequestView from '@/components/setup/CrsRequestView';

// Static export: the request id travels as a query parameter (/master/crs/view/?id=<TransactionId>).
function ById() {
  const id = useSearchParams().get('id') ?? '';
  return <CrsRequestView key={id} transId={id} />;
}

export default function Page() {
  return (
    <div className="page crs-view-screen">
      <Suspense fallback={null}>
        <ById />
      </Suspense>
    </div>
  );
}
