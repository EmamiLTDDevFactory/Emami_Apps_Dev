'use client';
import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useSamadhan } from '@/lib/context';
import { AccessTab } from './admin/Access';
import { AuthzTab } from './admin/Authz';
import { Tabs } from './ui';

/*
   Access control (2026-12-06): one visible menu for "who can open Samadhan, which menus they see and what they may do".
   The same two screens as Admin > Roles & access and Admin > Authorization cockpit, brought to the front:
     - People & roles: who has Samadhan and as Agent / Supervisor / Admin (Emami Apps Manage Access);
     - Menus & permissions: profiles, the permission matrix (every menu has its own key: Service overview, Assets & CMDB,
       Registers, Public portal ...), per-person grants / denials with expiry, data scope, access review, change log.
   Needs admin.authorization (Admins); every change is audited.
*/
type Tab = 'people' | 'permissions';

export default function AccessControl() {
  const { go } = useSamadhan();
  const [tab, setTab] = useState<Tab>('people');
  return (
    <div className="space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight"><ShieldCheck size={20} className="text-accent" /> Access control</h2>
        <p className="text-sm text-muted">Who can open Samadhan, which menus each person sees and what they may do. A menu someone may not use is hidden for them, and the server refuses it too.</p>
      </div>
      <Tabs label="Access control" value={tab} onChange={setTab} tabs={[{ id: 'people', label: 'People & roles' }, { id: 'permissions', label: 'Menus & permissions' }]} />
      {tab === 'people' && <AccessTab />}
      {tab === 'permissions' && <AuthzTab onOpenTab={(t) => (t === 'access' ? setTab('people') : go('admin'))} />}
    </div>
  );
}
