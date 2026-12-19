import { useId } from 'react'
import { LayoutGroup, motion } from 'motion/react'
import {
  ReducedMotionConfig,
  spring,
  useTempoTransition,
} from '@animate-ui/react/utils/motion'

/**
 * Segmented tab pill control aligned with Figma rounded pill switcher (24:659)
 * and Animate UI sliding pill selection indicator.
 */
export default function SegmentedControl(props) {
  return (
    <ReducedMotionConfig>
      <SegmentedControlInner {...props} />
    </ReducedMotionConfig>
  )
}

function SegmentedControlInner({
  options = [],
  value,
  onChange,
  variant = 'obsidian',
  size = 'md',
  fullWidth = false,
  className = '',
  ariaLabel = 'Pilihan segmen',
}) {
  const groupId = useId()
  const selectionTransition = useTempoTransition(spring.selection)

  const pillSurfaceClass =
    variant === 'vermilion'
      ? 'bg-[#F14E23] shadow-[0_2px_8px_rgba(241,78,35,0.28)]'
      : 'bg-[#141513] shadow-xs'

  const activeTextClass =
    variant === 'vermilion'
      ? 'text-white font-bold'
      : 'text-[#FAFAF7] font-semibold'

  const sizeClass =
    size === 'sm'
      ? 'py-1.5 px-3 text-[11.5px]'
      : 'py-2 px-3.5 text-[12px]'

  return (
    <LayoutGroup id={`segmented-${groupId}`}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={`bg-white border border-[#E6E4DD] rounded-full p-1 gap-1 ${
          fullWidth ? 'flex w-full' : 'inline-flex items-center'
        } ${className}`}
      >
        {options.map((opt) => {
          const optionValue = typeof opt === 'string' ? opt : opt.value
          const optionLabel = typeof opt === 'string' ? opt : opt.label
          const optionCount = typeof opt === 'object' ? opt.count : undefined
          const Icon = typeof opt === 'object' ? opt.icon : undefined
          const isActive = optionValue === value

          return (
            <button
              key={String(optionValue)}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange?.(optionValue)}
              className={`relative rounded-full flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                fullWidth ? 'flex-1 min-w-0' : ''
              } ${sizeClass} ${
                isActive
                  ? activeTextClass
                  : 'text-[#5F605A] hover:text-[#141513] font-medium'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="segmented-pill"
                  transition={selectionTransition}
                  aria-hidden="true"
                  className={`absolute inset-0 rounded-full ${pillSurfaceClass}`}
                />
              )}
              <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
                {Icon && <Icon size={14} weight={isActive ? 'bold' : 'regular'} />}
                <span>{optionLabel}</span>
                {optionCount !== undefined && optionCount !== null && (
                  <span
                    className={`text-[10.5px] font-mono-num px-1.5 py-0.5 rounded-full leading-none transition-colors ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F7F6F2] text-[#8F9089]'
                    }`}
                  >
                    {optionCount}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </LayoutGroup>
  )
}
