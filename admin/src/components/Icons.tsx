/**
 * Iconos de trazo (stroke), 24x24, `currentColor`. Los botones de cabecera (.hbtn)
 * los escalan a 15px. Sin emojis: el peso visual debe ser el mismo en todos.
 */

type IconProps = { size?: number };

function Stroke({ size = 24, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function IconQuote(props: IconProps) {
  return (
    <Stroke {...props}>
      <path d="M6 2.5h9l3 3v16l-2.5-1.6L13 21l-2.5-1.6L8 21l-2-1.5V2.5z" />
      <path d="M9 8h6M9 12h6M9 16h4" />
    </Stroke>
  );
}

export function IconCalendar(props: IconProps) {
  return (
    <Stroke {...props}>
      <rect x="3" y="4.5" width="18" height="16" rx="2" />
      <path d="M3 9.5h18M8 2.5v4M16 2.5v4" />
    </Stroke>
  );
}

export function IconHeadset(props: IconProps) {
  return (
    <Stroke {...props}>
      <path d="M4 13v-1a8 8 0 0 1 16 0v1" />
      <rect x="2.5" y="13" width="4" height="6.5" rx="1.6" />
      <rect x="17.5" y="13" width="4" height="6.5" rx="1.6" />
      <path d="M20 19.5a4 4 0 0 1-4 4h-2" />
    </Stroke>
  );
}

export function IconSearch(props: IconProps) {
  return (
    <Stroke {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4-4" />
    </Stroke>
  );
}

export function IconUser(props: IconProps) {
  return (
    <Stroke {...props}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5" />
    </Stroke>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <Stroke {...props}>
      <path d="M5 13l4 4L19 7" />
    </Stroke>
  );
}

export function Drop({ size = 20, fill = 'var(--acc)' }: { size?: number; fill?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2C12 2 5 10.2 5 15a7 7 0 0 0 14 0C19 10.2 12 2 12 2Z" style={{ fill }} />
    </svg>
  );
}
