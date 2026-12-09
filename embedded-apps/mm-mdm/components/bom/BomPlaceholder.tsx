import { IconBom } from '../icons';

/** A tab of Bill of Materials that is not built yet */
export default function BomPlaceholder({ title, text }: { title: string; text: string }) {
  return (
    <section className="card placeholder">
      <span className="empty-icon" aria-hidden><IconBom size={22} /></span>
      <h2>{title}</h2>
      <p className="muted">{text}</p>
      <p className="muted small">This screen isn’t built yet.</p>
    </section>
  );
}
