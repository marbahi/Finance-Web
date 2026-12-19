import { Button as AnimateButton } from '@animate-ui/react/primitives/buttons/button'

const STATUS_STYLES = {
  due: {
    container: 'bg-[#FFF0EB] text-[#F14E23]',
    dot: 'bg-[#F14E23]',
    defaultLabel: 'Perlu bayar',
  },
  danger: {
    container: 'bg-[#FFF0EB] text-[#F14E23]',
    dot: 'bg-[#F14E23]',
    defaultLabel: 'Perlu bayar',
  },
  scheduled: {
    container: 'bg-[#EDF3FF] text-[#3568E8]',
    dot: 'bg-[#3568E8]',
    defaultLabel: 'Terjadwal',
  },
  cobalt: {
    container: 'bg-[#EDF3FF] text-[#3568E8]',
    dot: 'bg-[#3568E8]',
    defaultLabel: 'Terjadwal',
  },
  auto: {
    container: 'bg-[#F7F6F2] text-[#5F605A]',
    dot: 'bg-[#5F605A]',
    defaultLabel: 'Auto-pay',
  },
  neutral: {
    container: 'bg-[#F7F6F2] text-[#5F605A]',
    dot: 'bg-[#5F605A]',
    defaultLabel: 'Auto-pay',
  },
  success: {
    container: 'bg-[#EEF9D9] text-[#356000]',
    dot: 'bg-[#356000]',
    defaultLabel: 'Lunas',
  },
  lime: {
    container: 'bg-[#EEF9D9] text-[#356000]',
    dot: 'bg-[#A7E344]',
    defaultLabel: 'Aktif',
  },
  warning: {
    container: 'bg-[#FFF6E0] text-[#9A6300]',
    dot: 'bg-[#E8A422]',
    defaultLabel: 'Menunggu',
  },
}

/**
 * Status pill indicator aligned with Figma `StatusPill` (4:57).
 */
export function StatusPill({
  status = 'due',
  label,
  children,
  dot = true,
  className = '',
}) {
  const key = String(status).toLowerCase()
  const style = STATUS_STYLES[key] || STATUS_STYLES.auto
  const text = children ?? label ?? style.defaultLabel

  return (
    <span
      className={`inline-flex items-center justify-center gap-[5px] px-2 py-[3px] rounded-full text-[10.5px] font-semibold leading-none whitespace-nowrap ${style.container} ${className}`}
    >
      {dot && <span className={`w-[5px] h-[5px] rounded-full shrink-0 ${style.dot}`} aria-hidden="true" />}
      <span>{text}</span>
    </span>
  )
}

const BUTTON_VARIANTS = {
  primary: 'fm-cta-vermilion px-4 py-[9px] text-[12.5px] font-bold',
  secondary: 'fm-pill-btn px-[15px] py-[9px] text-[12.5px] font-semibold',
  pill: 'fm-pill-btn px-3 py-[6px] text-[12px] font-semibold',
  obsidian: 'bg-[#141513] text-[#FAFAF7] hover:bg-[#232521] rounded-full px-4 py-[9px] text-[12.5px] font-semibold transition-colors',
}

/**
 * Pill button aligned with Figma `Button` variants (4:47: Primary, Secondary, PillCTA)
 * with Animate UI spring press feedback.
 */
export function Button({
  variant = 'primary',
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const variantKey = String(variant).toLowerCase() === 'pillcta' ? 'pill' : String(variant).toLowerCase()
  const variantClass = BUTTON_VARIANTS[variantKey] || BUTTON_VARIANTS.primary

  return (
    <AnimateButton
      type={type}
      hoverScale={1}
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${variantClass} ${className}`}
      {...props}
    >
      {children}
    </AnimateButton>
  )
}

export default StatusPill
