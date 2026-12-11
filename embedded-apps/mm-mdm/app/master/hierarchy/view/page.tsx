'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import PhRequestView from '@/components/setup/PhRequestView';

// Static export: the request id travels as a query parameter (/master/hierarchy/view/?id=<TransactionId>).
function ById() {
  const id = useSearchParams().get('id') ?? '';
  return <PhRequestView key={id} transId={id} />;
}

export default function Page() {
  return (
    <div className="page ph-view-screen">
      <Suspense fallback={null}>
        <ById />
      </Suspense>
    </div>
  );
}
