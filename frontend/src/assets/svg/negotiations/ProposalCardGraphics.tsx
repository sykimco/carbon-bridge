interface ProposalNotchProps {
  className: string;
  edgeClassName: string;
  gapClassName: string;
}

export function ProposalNotch({ className, edgeClassName, gapClassName }: ProposalNotchProps) {
  return (
    <svg className={className} width="11" height="20" viewBox="0 0 11 20" aria-hidden="true">
      <path className={edgeClassName} d="M0 0A10 10 0 0 1 0 20" />
      <path className={gapClassName} d="M0 0.6V19.4" />
    </svg>
  );
}

export function ProposalPerforation({ className }: { className: string }) {
  return (
    <svg className={className} width="100%" height="2" aria-hidden="true">
      <line x1="1" y1="1" x2="100%" y2="1" />
    </svg>
  );
}
