'use client';

import { useEffect, useState } from 'react';
import { getAdminSession } from '@/lib/admin/adminApi';
import { LoadingState } from '../ui';
import FieldControlPanel from './rules/FieldControlPanel';

/**
 * Fields of each view per material type: the admin ticks the fields that are to be filled in a view, and only those are shown
 * at every level (initiator, reviewer, approver). Same SAP field control as "Rules maintenance - Field control", on its own screen.
 */
export default function ViewFieldsScreen() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  useEffect(() => { getAdminSession().then((s) => setIsAdmin(!!s.isAdmin)).catch(() => setIsAdmin(false)); }, []);
  if (isAdmin === null) return <section className="card"><LoadingState text="Checking your access…" /></section>;
  return (
    <>
      <section className="card rules-screen">
        <p className="muted rl-lead">
          Choose a material type and a view, then tick the fields that are to be visible for filling. Fields left unticked are hidden in that view at every
          level. Keep the fields SAP needs to create the material (for example MRP controller) ticked: the reviewer&rsquo;s check stops a request that SAP would refuse.
          Saving publishes a new version of the material type&rsquo;s field control; the previous version stays readable.
        </p>
        {!isAdmin && <div className="alert alert-warn rl-msg" role="status"><div><p>Your access to this area is read only. Saving needs the Admin role of Material master.</p></div></div>}
      </section>
      <FieldControlPanel canEdit={isAdmin} grouped />
    </>
  );
}
