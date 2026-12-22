export function Owl() {
  return (
    <svg viewBox="0 0 72 72" width="52" height="52" aria-hidden="true" className="owl">
      <path
        fill="#066b68"
        stroke="#fff"
        strokeWidth="2"
        d="M11 20Q16 12 36 15Q59 11 62 25L64 43Q68 66 36 68Q4 66 8 43Z"
      />
      <path fill="#35bca9" d="M11 22Q36 10 60 22L60 43Q60 58 36 63Q11 60 11 45Z" />
      <path fill="#fff5d7" d="M36 29C12 8-3 54 29 54L36 62 43 54C76 54 60 8 36 29Z" />
      <g className="owl-eyes">
        {[24, 48].map((x) => (
          <g key={x}>
            <circle cx={x} cy="39" r="10.9" fill="white" stroke="#113759" strokeWidth="2.2" />
            <circle cx={x} cy="39" r="6.8" fill="#102942" />
            <circle cx={x - 2} cy="36" r="2.3" fill="white" />
            <circle cx={x + 3} cy="41" r="1" fill="#7eead9" />
          </g>
        ))}
      </g>
      <path d="M31 46Q36 42 41 46L36 52Z" fill="#ed9523" />
      <path d="M18 11H54V22Q36 16 18 22Z" fill="#102942" />
      <path d="M5 11 36 2 67 11 36 20Z" fill="#244f79" stroke="white" strokeWidth="1.4" />
      <path d="M36 11 10 14V28" stroke="#ffc459" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="10" cy="28" r="2.8" fill="#ffc459" />
      <path
        d="M18 64q5-7 11 1M43 65q6-8 11-1"
        stroke="#ffbc4a"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
