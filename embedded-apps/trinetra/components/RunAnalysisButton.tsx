export default function RunAnalysisButton({
  color,
  running,
  onClick,
}: {
  color: string;
  running: boolean;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      disabled={running}
      onClick={onClick}
      style={{ color }}
      className="text-sm italic underline decoration-1 underline-offset-2 transition hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {running ? "Running..." : "Run analysis"}
    </button>
  );
}
