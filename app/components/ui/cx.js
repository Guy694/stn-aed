// Tiny className joiner (no clsx/tailwind-merge dependency).
export function cx(...parts) {
  return parts.filter(Boolean).join(' ');
}
