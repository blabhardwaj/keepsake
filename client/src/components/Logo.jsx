export default function Logo({ size = 28, isMuted }) {
  const [ring, heart, dot] = isMuted
    ? ['#D4D4D8', '#93B4FF', '#F9A8D4']
    : ['#0A0A0B', '#2F6BFF', '#F472B6'];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 30 30"
      aria-hidden="true"
      className="flex-none"
    >
      <circle
        cx="15"
        cy="15"
        r="13"
        fill="none"
        stroke={ring}
        strokeWidth="3.5"
      />
      <circle cx="15" cy="15" r="6.5" fill={heart} />
      <circle cx="19" cy="11" r="2.6" fill={dot} />
    </svg>
  );
}
