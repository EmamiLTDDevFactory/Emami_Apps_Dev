'use client';
/**
 * Billing - VF01 / VF03 / VF11 in one place:
 *   To invoice        goods-issued deliveries without an invoice -> create invoices in bulk (IRN by the GSP)
 *   Invoice register  every billing document with IRN / e-way bill status; click = display, cancel (S1)
 *   Memos to bill     credit / debit memo requests waiting for approval or billing (four-eyes)
 */
import type { Me } from '@/lib/types';
import { Tabs, useNav } from '../ui';
import MoneyScreen from './MoneyScreen';
import { ReportView } from './ReportsScreen';
import { MemoList } from './SalesOrdersScreen';

type Tab = 'invoice' | 'register' | 'memos';

export default function BillingScreen({ me }: { me: Me }) {
  const { route, go } = useNav();
  const tab = (['invoice', 'register', 'memos'].includes(route.query.tab) ? route.query.tab : 'invoice') as Tab;
  return (
    <div className="space-y-4">
      <Tabs tabs={[{ id: 'invoice' as Tab, label: 'To invoice' }, { id: 'register' as Tab, label: 'Invoice register' }, { id: 'memos' as Tab, label: 'Memos to approve & bill' }]} value={tab}
        onChange={(t) => go('/billing', { tab: t })} />
      {tab === 'invoice' && <MoneyScreen me={me} section="invoice" />}
      {tab === 'register' && <ReportView id="billing-register" compact />}
      {tab === 'memos' && <MemoList pending />}
    </div>
  );
}
