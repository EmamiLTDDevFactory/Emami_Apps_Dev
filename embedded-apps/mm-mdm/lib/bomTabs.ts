/** The options of Bill of Materials: the tabs of its pages and the tiles of its landing page (same colours as Material Master) */
export const BOM_TABS: { href: string; label: string; color: 'green' | 'blue' | 'orange' | 'violet' }[] = [
  { href: '/master/bom/search', label: 'Search', color: 'green' },
  { href: '/master/bom/new', label: 'Create new request', color: 'blue' },
  { href: '/master/bom/mass-change', label: 'Mass change', color: 'orange' },
  { href: '/master/bom/mass-create', label: 'BOM mass creation', color: 'violet' },
  { href: '/master/bom/extend', label: 'Extend / copy to new plant', color: 'blue' },
];
