/**
 * Segmented tab pill control aligned with Figma rounded pill switcher (24:659).
 */
export default function SegmentedControl({
  options = [],
  value,
  onChange,
  variant = 'obsidian',
  size = 'md',
  fullWidth = false,
  className = '',
  ariaLabel = 'Pilihan segmen',
}) {
  const activeClass =
    variant === 'vermilion'
      ? 'bg-[#F14E23] text-white font-bold shadow-[0_2px_8px_rgba(241,78,35,0.28)]'
      : 'bg-[#141513] text-[#FAFAF7] font-semibold shadow-xs'

  const sizeClass =
    size === 'sm'
      ? 'py-1.5 px-3 text-[11.5px]'
      : 'py-2 px-3.5 text-[12px]'

  return (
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
            className={`rounded-full flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
              fullWidth ? 'flex-1 min-w-0' : ''
            } ${sizeClass} ${
              isActive
                ? activeClass
                : 'text-[#5F605A] hover:text-[#141513] font-medium'
            }`}
          >
            {Icon && <Icon size={14} weight={isActive ? 'bold' : 'regular'} />}
            <span>{optionLabel}</span>
            {optionCount !== undefined && optionCount !== null && (
              <span
                className={`text-[10.5px] font-mono-num px-1.5 py-0.5 rounded-full leading-none ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-[#F7F6F2] text-[#8F9089]'
                }`}
              >
                {optionCount}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
