const radius = 42;
const circumference = 2 * Math.PI * radius;

interface ScoreRingProps {
  score: number;
  scoreLabel: string;
  className: string;
  scoreClassName: string;
}

export function ScoreRing({ score, scoreLabel, className, scoreClassName }: ScoreRingProps) {
  return (
    <svg className={className} viewBox="0 0 112 112" role="img" aria-label="AI 모델 점수">
      <title>{`AI 모델 점수 ${scoreLabel}`}</title>
      <circle cx="56" cy="56" r={radius} />
      <circle
        className={scoreClassName}
        cx="56"
        cy="56"
        r={radius}
        strokeDasharray={`${circumference * score} ${circumference}`}
        transform="rotate(-90 56 56)"
      />
      <text x="56" y="63">{scoreLabel}</text>
    </svg>
  );
}
