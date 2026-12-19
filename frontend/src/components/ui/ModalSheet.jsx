import { useEffect, useId, useRef, useSyncExternalStore } from 'react'
import { AnimatePresence, motion, useIsPresent } from 'motion/react'
import {
  ReducedMotionConfig,
  blur,
  scale,
  spring,
  transition as motionTransition,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion'
import { X } from '@phosphor-icons/react'

const MOBILE_QUERY = '(max-width: 767px)'

function subscribeMedia(callback) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {}
  }
  const mq = window.matchMedia(MOBILE_QUERY)
  mq.addEventListener('change', callback)
  return () => mq.removeEventListener('change', callback)
}

function getMobileSnapshot() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia(MOBILE_QUERY).matches
}

function getServerSnapshot() {
  return false
}

const TIPPED = `perspective(500px) rotateX(-20deg) scale(${scale.dialog})`
const UPRIGHT = 'perspective(500px) rotateX(0deg) scale(1)'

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
  variant = 'default',
}) {
  const titleId = useId()
  const isMobile = useSyncExternalStore(subscribeMedia, getMobileSnapshot, getServerSnapshot)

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

  return (
    <ReducedMotionConfig>
      <AnimatePresence>
        {open && (
          <ModalSheetBody
            key={variant === 'palette' ? 'palette' : isMobile ? 'sheet' : 'dialog'}
            onClose={onClose}
            title={title}
            subtitle={subtitle}
            titleId={titleId}
            maxWidth={maxWidth}
            className={className}
            ariaLabel={ariaLabel}
            variant={variant}
            isMobile={isMobile}
          >
            {children}
          </ModalSheetBody>
        )}
      </AnimatePresence>
    </ReducedMotionConfig>
  )
}

function ModalSheetBody({
  onClose,
  title,
  subtitle,
  titleId,
  children,
  maxWidth,
  className,
  ariaLabel,
  variant,
  isMobile,
}) {
  const isPresent = useIsPresent()
  const reduce = useShouldReduceMotion()
  const panelRef = useRef(null)
  const previousFocusRef = useRef(null)

  const overlayTransition = useTempoTransition(
    variant === 'palette' ? motionTransition.menu : motionTransition.overlay
  )
  const menuTransition = useTempoTransition(motionTransition.menu)
  const tipTransition = useTempoTransition(spring.dialog)
  const fadeTransition = useTempoTransition(motionTransition.dialogFade)
  const sheetTransition = useTempoTransition(motionTransition.sheet)
  const dismissTransition = useTempoTransition(motionTransition.dismiss)
  const pressTransition = useTempoTransition(spring.press)

  useEffect(() => {
    previousFocusRef.current = document.activeElement
    const frame = requestAnimationFrame(() => {
      const panel = panelRef.current
      if (panel && !panel.contains(document.activeElement)) {
        panel.focus({ preventScroll: true })
      }
    })
    return () => {
      cancelAnimationFrame(frame)
      const prev = previousFocusRef.current
      if (
        prev &&
        typeof prev.focus === 'function' &&
        document.contains(prev) &&
        !document.querySelector('[role="dialog"]')
      ) {
        prev.focus({ preventScroll: true })
      }
    }
  }, [])

  const isPalette = variant === 'palette'

  const backdropProps = isPalette
    ? {
        className: 'fixed inset-0 bg-[#141513]/40',
        initial: { opacity: 0 },
        animate: { opacity: 1, transition: menuTransition },
        exit: { opacity: 0, transition: menuTransition },
      }
    : {
        className: 'fixed inset-0',
        initial: { backgroundColor: 'rgba(20, 21, 19, 0)', backdropFilter: 'blur(0px)' },
        animate: {
          backgroundColor: 'rgba(20, 21, 19, 0.45)',
          backdropFilter: 'blur(2px)',
          transition: overlayTransition,
        },
        exit: {
          backgroundColor: 'rgba(20, 21, 19, 0)',
          backdropFilter: 'blur(0px)',
          transition: overlayTransition,
        },
      }

  let panelInitial
  let panelAnimate
  let panelExit

  if (isPalette) {
    panelInitial = { opacity: 0, scale: scale.menu }
    panelAnimate = { opacity: 1, scale: 1, transition: menuTransition }
    panelExit = { opacity: 0, scale: scale.menu, transition: menuTransition }
  } else if (isMobile) {
    const shown = 'translateY(0%)'
    const hidden = { opacity: 0, transform: reduce ? shown : 'translateY(100%)' }
    panelInitial = hidden
    panelAnimate = { opacity: 1, transform: shown, transition: sheetTransition }
    panelExit = { ...hidden, transition: dismissTransition }
  } else {
    const hidden = {
      opacity: 0,
      filter: blur.surface,
      transform: reduce ? UPRIGHT : TIPPED,
    }
    panelInitial = hidden
    panelAnimate = {
      opacity: 1,
      filter: 'blur(0px)',
      transform: UPRIGHT,
      transition: { ...tipTransition, opacity: fadeTransition },
      transitionEnd: { filter: 'none' },
    }
    panelExit = {
      ...hidden,
      transition: dismissTransition,
    }
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex ${
        isPalette ? 'items-center p-4' : 'items-end md:items-center md:p-4'
      } justify-center ${isPresent ? '' : 'pointer-events-none'}`}
      role={isPresent ? 'dialog' : undefined}
      aria-modal={isPresent ? 'true' : undefined}
      aria-hidden={!isPresent || undefined}
      inert={!isPresent}
      aria-labelledby={isPresent && title ? titleId : undefined}
      aria-label={isPresent && !title ? ariaLabel || 'Dialog' : undefined}
    >
      {/* Backdrop */}
      <motion.div
        {...backdropProps}
        onClick={() => onClose?.()}
        aria-hidden="true"
      />

      {/* Sheet / Modal Panel */}
      <motion.div
        ref={panelRef}
        tabIndex={-1}
        initial={panelInitial}
        animate={panelAnimate}
        exit={panelExit}
        className={`relative z-10 w-full ${maxWidth} bg-[#F4F3EF] border-t md:border border-[#E6E4DD] ${
          isPalette ? 'rounded-[22px]' : 'rounded-t-[26px] md:rounded-[24px]'
        } shadow-[0_12px_32px_rgba(20,21,19,0.2)] flex flex-col max-h-[90vh] md:max-h-[85vh] overflow-hidden outline-none ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile top drag handle */}
        {!isPalette && (
          <div className="md:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
            <div className="w-10 h-1 rounded-full bg-[#CFCDC4]" />
          </div>
        )}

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
              <motion.button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                initial={{ transform: 'scale(1)' }}
                whileTap={reduce ? undefined : { transform: `scale(${scale.press})` }}
                transition={pressTransition}
                className="w-8 h-8 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#141513] hover:bg-[#F7F6F2] transition-colors shrink-0 cursor-pointer"
              >
                <X size={14} weight="bold" />
              </motion.button>
            )}
          </div>
        )}

        {/* Scrollable Content */}
        <div className="px-[18px] md:px-6 pb-6 pt-0.5 overflow-y-auto min-h-0">
          {children}
        </div>
      </motion.div>
    </div>
  )
}
