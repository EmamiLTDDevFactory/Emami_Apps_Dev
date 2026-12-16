import BomNav from '@/components/bom/BomNav';
import { BOM_SCREEN } from '@/lib/bomStyles';

export default function BomLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`page ${BOM_SCREEN}`}>
      <BomNav />
      {children}
    </div>
  );
}
