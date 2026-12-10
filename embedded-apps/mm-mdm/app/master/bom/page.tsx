import Link from 'next/link';
import { BOM_TABS } from '@/lib/bomTabs';
import { IconCopy, IconEdit, IconGrid, IconLayers, IconPlus, IconSearch } from '@/components/icons';

const ICONS = [IconSearch, IconPlus, IconEdit, IconGrid, IconCopy];

/** Landing of Bill of Materials: one big tile per option, each opens its page (which then shows the tabs) */
export default function Page() {
  return (
    <div className="bom-tiles">
      {BOM_TABS.map((t, i) => {
        const Icon = ICONS[i] ?? IconLayers;
        return (
          <Link key={t.href} href={t.href} className={`bom-tile bom-tile-${t.color}`}>
            <span className="bom-tile-icon" aria-hidden><Icon size={34} /></span>
            <span className="bom-tile-label">{t.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
