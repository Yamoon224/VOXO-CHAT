// Drapeaux en SVG : les emojis de drapeaux ne s'affichent pas sous Windows (Chrome/Edge montrent « FR »).
export function Flag({ country, className = 'h-3.5 w-5' }) {
  const common = { viewBox: '0 0 30 20', className: `${className} shrink-0 rounded-[2px] shadow-[0_0_0_1px_rgba(15,23,42,0.18)]`, role: 'img', 'aria-hidden': true }
  if (country === 'US') {
    // 13 bandes (rouge/blanc) et un canton bleu étoilé, simplifiés pour rester lisibles à 20 px.
    return (
      <svg {...common}>
        <rect width="30" height="20" fill="#fff" />
        {[0, 2, 4, 6, 8, 10, 12].map((row) => <rect key={row} y={row * (20 / 13)} width="30" height={20 / 13} fill="#B22234" />)}
        <rect width="12.5" height={20 * 7 / 13} fill="#3C3B6E" />
        {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <circle key={`${r}${c}`} cx={2 + c * 2.9 + (r % 2) * 1.4} cy={2 + r * 3} r="0.75" fill="#fff" />))}
      </svg>
    )
  }
  return (
    <svg {...common}>
      <rect width="10" height="20" fill="#0055A4" />
      <rect x="10" width="10" height="20" fill="#fff" />
      <rect x="20" width="10" height="20" fill="#EF4135" />
    </svg>
  )
}
