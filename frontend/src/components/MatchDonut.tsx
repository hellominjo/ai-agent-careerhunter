interface MatchDonutProps {
  score: number;
}

export default function MatchDonut({
  score,
}: MatchDonutProps) {

  const value = Math.round(
    Math.min(100, Math.max(0, score))
  );

 const color =
  value >= 90 ? "#0D9488" :
  value >= 80 ? "#315DC5" :
  value >= 70 ? "#e6a27b" :
  "#A0AEC0";

  return (
    <div
      className="match-donut"
      role="img"
      aria-label={`직무 적합도 ${value}%`}
      style={{
        background: `conic-gradient(
            ${color} ${value}%,
            #EDF0F5 ${value}%
        )`,
       }}
    >
      <div className="match-donut-inner">

        <strong style={{ color }}>
          {value}%
        </strong>

        <span>적합도</span>

      </div>
    </div>
  );
}