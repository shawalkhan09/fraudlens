export default function Logo({ size = 48 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 4 8 13v17c0 14 10 26 24 30 14-4 24-16 24-30V13z" fill="#0b5ed7" />
      <circle cx="29" cy="29" r="11" fill="none" stroke="#fff" strokeWidth="5" />
      <path d="m37 37 11 11" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
