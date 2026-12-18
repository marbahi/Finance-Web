export default function BrandLogo({ size = 32, className = '' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fm-brand-bg" x1="48" y1="24" x2="464" y2="488" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22241F" />
          <stop offset="100%" stopColor="#111210" />
        </linearGradient>
        <linearGradient id="fm-brand-lime" x1="212" y1="120" x2="392" y2="188" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B9F25A" />
          <stop offset="100%" stopColor="#96D82D" />
        </linearGradient>
        <linearGradient id="fm-brand-vermilion" x1="324" y1="212" x2="392" y2="280" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF653A" />
          <stop offset="100%" stopColor="#E54116" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="124" fill="url(#fm-brand-bg)" />
      <rect x="4" y="4" width="504" height="504" rx="120" stroke="#FFFFFF" strokeOpacity="0.08" strokeWidth="4" />
      <rect x="120" y="120" width="68" height="272" rx="34" fill="#F4F3EF" />
      <rect x="212" y="120" width="180" height="68" rx="34" fill="url(#fm-brand-lime)" />
      <rect x="212" y="212" width="94" height="68" rx="34" fill="#F4F3EF" fillOpacity="0.9" />
      <circle cx="358" cy="246" r="34" fill="url(#fm-brand-vermilion)" />
    </svg>
  )
}
