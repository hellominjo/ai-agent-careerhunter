interface ScoreBarProps {
  score: number;
  label?: string;
}

export default function ScoreBar({
  score,
  label,
}: ScoreBarProps) {

  const value = Math.min(
    100,
    Math.max(0, score)
  );

  return (
    <div className="score-bar-wrapper">

      {label && (
        <div className="score-bar-label">
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      )}

      <div
        className="score-bar-track"
        role="progressbar"
        aria-label={label || "직무 적합도"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <div
          className="score-bar-fill"
          style={{ width: `${value}%` }}
        />
      </div>

    </div>
  );
}