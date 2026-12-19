import { useEffect, useId } from 'react'
import { X } from '@phosphor-icons/react'

/**
 * Responsive dialog that renders as a centered modal on desktop (md:)
 * and a bottom sheet with a top drag handle on mobile (< 768px).
 */
export default function ModalSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
  className = '',
  ariaLabel,
}) {
  const titleId = useId()

  useEffect(() => {
    if (!open) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? ariaLabel || 'Dialog' : undefined}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#141513]/45 backdrop-blur-[2px] transition-opacity"
        onClick={() => onClose?.()}
        aria-hidden="true"
      />

      {/* Sheet / Modal Panel */}
      <div
        className={`relative z-10 w-full ${maxWidth} bg-[#F4F3EF] border-t md:border border-[#E6E4DD] rounded-t-[26px] md:rounded-[24px] shadow-[0_12px_32px_rgba(20,21,19,0.2)] flex flex-col max-h-[90vh] md:max-h-[85vh] overflow-hidden ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile top drag handle */}
        <div className="md:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[#CFCDC4]" />
        </div>

        {/* Header */}
        {(title || subtitle || onClose) && (
          <div className="flex items-start justify-between gap-3 px-[18px] md:px-6 pt-2 md:pt-5 pb-3 shrink-0">
            <div className="min-w-0">
              {title && (
                <h2
                  id={titleId}
                  className="text-[16px] md:text-[18px] font-bold text-[#141513] tracking-[-0.01em] leading-snug"
                >
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-[11.5px] md:text-xs text-[#8F9089] mt-0.5 leading-snug">
                  {subtitle}
                </p>
              )}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="w-8 h-8 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#141513] hover:bg-[#F7F6F2] transition-colors shrink-0 cursor-pointer"
              >
                <X size={14} weight="bold" />
              </button>
            )}
          </div>
        )}

        {/* Scrollable Content */}
        <div className="px-[18px] md:px-6 pb-6 pt-0.5 overflow-y-auto min-h-0">
          {children}
        </div>
      </div>
    </div>
  )
}
