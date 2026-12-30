// Handwritten initial shared with the favicon and social cards.
const signature = 'M7.5 27.5C8.6 23 9.6 19 10.4 15.6c.3 4 .2 8 .1 12C11.6 21.4 13.6 16 16.6 16c2.4 0 2.8 2 2.8 4.6v7c1-6.2 3-11.6 6.1-11.6 2.4 0 2.8 2 2.8 4.6v4.2c0 2.3 1.4 3.5 3.6 2.4'

export default function Monogram({ size = 34 }: { size?: number }) {
  return (
    <svg
      className="monogram"
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <rect className="monogram-plate" width="40" height="40" rx="9" />
      <path className="monogram-stroke" pathLength="1" d={signature} />
      <path className="monogram-nib" pathLength="1" d={signature} display="none" />
      <circle className="monogram-dot" cx="34.6" cy="26.6" r="2.1" />
    </svg>
  )
}
