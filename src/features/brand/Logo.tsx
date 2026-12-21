/** Ikon Sopafe: huruf S berupa jalur alur dengan simpul dan panah. Warna mengikuti `currentColor`. */
export function LogoMark({ className = "h-8 w-auto", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg aria-hidden viewBox="270 190 1390 1540" className={className} style={style}>
      <path d="M1345 418H741A382.5 382.5 0 0 0 741 1183H1080" fill="none" stroke="currentColor" strokeWidth="133"/>
      <path d="M755 800H1190A383 383 0 0 1 1190 1566H435" fill="none" stroke="currentColor" strokeWidth="133"/>
      <path d="M1345 215L1637 418L1345 622Z" fill="currentColor" stroke="currentColor" strokeWidth="28" strokeLinejoin="round"/>
      <circle cx="755" cy="800" r="143" fill="currentColor"/>
      <circle cx="435" cy="1565" r="143" fill="currentColor"/>
      <circle cx="1177" cy="1183" r="103" fill="none" stroke="currentColor" strokeWidth="77"/>
    </svg>
  );
}
