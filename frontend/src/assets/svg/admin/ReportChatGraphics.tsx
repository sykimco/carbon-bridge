export function ReportChatAvatar({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="19.5" />
      <path d="M13.5 28.5V14h9v14.5M22.5 18.5h5v10M11.5 28.5h17M16.5 17.5h3M16.5 21h3M16.5 24.5h3" />
    </svg>
  );
}

export function ReportChatTail({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 10 14" aria-hidden="true">
      <path d="M10 0.5L1 5.5L10 13.5" />
    </svg>
  );
}
