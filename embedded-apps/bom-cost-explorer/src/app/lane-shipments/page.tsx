'use client';
// Budget > Lane wise shipments: its own route, loaded on demand.
import dynamic from 'next/dynamic';

const Screen = dynamic(() => import('@/components/lane/LaneScreen'), { ssr: false });

export default function Page() {
  return <Screen />;
}
