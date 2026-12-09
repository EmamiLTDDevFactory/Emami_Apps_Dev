import { IconCheck } from '../icons';

const STEPS = ['Search', 'Key data', 'BOM details', 'Reviewer'];

/** Step bar of the BOM request (existing .lstepper style): steps before the current one are done */
export default function BomSteps({ current }: { current: 1 | 2 | 3 | 4 }) {
  return (
    <ol className="lstepper bom-steps" aria-label="Steps of a BOM request">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const state = n < current ? 'ls-done' : n === current ? 'ls-active' : '';
        return (
          <li key={label} className={`ls ${state}`} aria-current={n === current ? 'step' : undefined}>
            <span className="ls-dot">{n < current ? <IconCheck size={14} /> : n}</span>
            <span className="ls-label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
