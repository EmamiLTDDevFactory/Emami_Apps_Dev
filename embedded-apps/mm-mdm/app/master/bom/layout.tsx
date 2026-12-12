import BomNav from '@/components/bom/BomNav';

export default function BomLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="page bom-screen">
      <BomNav />
      {children}
    </div>
  );
}
