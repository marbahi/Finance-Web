import { useState, useEffect, useMemo } from 'react'
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { LayoutGroup, motion } from 'motion/react'
import {
  ReducedMotionConfig,
  scale,
  spring,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion'
import { useAuth } from '../context/AuthContext'
import { useDummy } from '../data/DummyContext'
import BrandLogo from './BrandLogo'
import ModalSheet from './ui/ModalSheet'
import {
  ChartPieSlice,
  ArrowsLeftRight,
  Wallet,
  Folder,
  Target,
  HandCoins,
  Trophy,
  Repeat,
  FileText,
  ChartLine,
  GearSix,
  SignOut,
  CaretUpDown,
} from '@phosphor-icons/react'

const mainNavItems = [
  { to: '/', label: 'Dashboard', mobileLabel: 'Dashboard', icon: ChartPieSlice },
  { to: '/transactions', label: 'Transaksi', mobileLabel: 'Transaksi', icon: ArrowsLeftRight },
  { to: '/wallets', label: 'Dompet', mobileLabel: 'Dompet', icon: Wallet },
  { to: '/categories', label: 'Kategori', mobileLabel: 'Kategori', icon: Folder },
  { to: '/budgets', label: 'Anggaran', mobileLabel: 'Anggaran', icon: Target },
  { to: '/debts', label: 'Hutang / Piutang', mobileLabel: 'Hutang', icon: HandCoins },
  { to: '/goals', label: 'Target', mobileLabel: 'Target', icon: Trophy },
]

const planningNavItems = [
  { to: '/recurring', label: 'Berulang', mobileLabel: 'Berulang', icon: Repeat },
  { to: '/templates', label: 'Template', mobileLabel: 'Template', icon: FileText },
  { to: '/reports', label: 'Laporan', mobileLabel: 'Laporan', icon: ChartLine },
  { to: '/settings', label: 'Pengaturan', mobileLabel: 'Pengaturan', icon: GearSix },
]

const mobileMainItems = [
  ...mainNavItems.slice(0, 6),
]

const mobilePlanningItems = [
  mainNavItems[6], // Target
  ...planningNavItems,
]

const EMPTY_LIST = []

const bottomTabs = [
  { to: '/', label: 'Home' },
  { to: '/transactions', label: 'Catat' },
  { to: '/wallets', label: 'Dompet' },
  { to: '/budgets', label: 'Budget' },
]

function getInitials(name) {
  const cleaned = String(name || '').trim()
  if (!cleaned) return 'PG'
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return cleaned.slice(0, 2).toUpperCase()
}

export default function Layout() {
  return (
    <ReducedMotionConfig>
      <LayoutContent />
    </ReducedMotionConfig>
  )
}

function LayoutContent() {
  const auth = useAuth()
  const dummy = useDummy() || {}
  const wallets = dummy.wallets ?? EMPTY_LIST
  const transactions = dummy.transactions ?? EMPTY_LIST
  const budgets = dummy.budgets ?? EMPTY_LIST
  const debts = dummy.debts ?? EMPTY_LIST

  const navigate = useNavigate()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const reduce = useShouldReduceMotion()
  const selectionTransition = useTempoTransition(spring.selection)
  const pressTransition = useTempoTransition(spring.press)
  const progressTransition = useTempoTransition(spring.progress)

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  function handleLogout() {
    auth?.logout?.()
    navigate('/login', { replace: true })
  }

  const displayName = auth?.user?.username || 'Pengguna'
  const initials = getInitials(displayName)
  const activeDebtsCount = useMemo(
    () => debts.filter((d) => d.status === 'active').length,
    [debts]
  )

  const monthBudgetSummary = useMemo(() => {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()
    const rawMonthName = now.toLocaleDateString('id-ID', { month: 'long' })
    const monthName = rawMonthName.charAt(0).toUpperCase() + rawMonthName.slice(1)
    const monthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate()
    const daysLeft = Math.max(0, daysInMonth - now.getDate())

    const hasDatedBudgets = budgets.some((b) => b.month !== undefined && b.year !== undefined)
    const currentBudgets = hasDatedBudgets
      ? budgets.filter((b) => b.month === currentMonth && b.year === currentYear)
      : budgets

    const totalBudget = currentBudgets.reduce((sum, b) => sum + (Number(b.amount) || 0), 0)
    const totalSpent = currentBudgets.reduce((sum, b) => {
      const txSpent = transactions
        .filter(
          (t) =>
            t.type === 'expense' &&
            t.category === b.category &&
            String(t.date || '').startsWith(monthPrefix)
        )
        .reduce((s, t) => s + (Number(t.amount) || 0), 0)
      return sum + (txSpent > 0 || transactions.length > 0 ? txSpent : Number(b.spent) || 0)
    }, 0)

    const pct = totalBudget > 0 ? Math.min(100, Math.round((totalSpent / totalBudget) * 100)) : 0

    return { monthName, totalBudget, pct, daysLeft }
  }, [budgets, transactions])

  const isMoreRoute = !bottomTabs.some((t) =>
    t.to === '/' ? location.pathname === '/' : location.pathname.startsWith(t.to)
  )

  const getBadgeForPath = (path) => {
    if (path === '/transactions' && transactions.length > 0) {
      return { count: transactions.length, tone: 'neutral' }
    }
    if (path === '/debts' && activeDebtsCount > 0) {
      return { count: activeDebtsCount, tone: 'warning' }
    }
    return null
  }

  const renderDesktopNavLink = (item) => {
    const badge = getBadgeForPath(item.to)
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.to === '/'}
        className={({ isActive }) =>
          `relative flex items-center justify-between gap-2 px-[10px] py-2 rounded-[10px] text-[13px] transition-colors ${
            isActive
              ? 'font-semibold text-[#141513]'
              : 'text-[#5F605A] hover:text-[#141513] hover:bg-[#ECEAE4]/70 font-medium'
          }`
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <motion.span
                layoutId="sidebar-active-pill"
                data-active-pill="true"
                transition={selectionTransition}
                aria-hidden="true"
                className="absolute inset-0 bg-white border border-[#E6E4DD] rounded-[10px] shadow-[0_1px_2px_rgba(20,21,19,0.04)]"
              />
            )}
            <span className="relative z-10 flex items-center gap-[9px] min-w-0">
              <item.icon
                size={16}
                weight={isActive ? 'fill' : 'regular'}
                className={`shrink-0 transition-colors ${isActive ? 'text-[#141513]' : 'text-[#5F605A]'}`}
              />
              <span className="truncate">{item.label}</span>
            </span>
            {badge && (
              <span
                className={`relative z-10 px-1.5 py-0.5 rounded-full text-[10px] font-mono-num font-semibold leading-none shrink-0 ${
                  badge.tone === 'warning'
                    ? 'bg-[#FFF0EB] text-[#F14E23]'
                    : 'bg-[#F7F6F2] text-[#5F605A] border border-[#E6E4DD]'
                }`}
              >
                {badge.count}
              </span>
            )}
          </>
        )}
      </NavLink>
    )
  }

  const renderMobileMenuTile = (item) => {
    const isActive =
      item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
    const badge = getBadgeForPath(item.to)
    const tileLabel = badge ? `${item.mobileLabel} (${badge.count})` : item.mobileLabel

    return (
      <motion.div
        key={item.to}
        initial={{ transform: 'scale(1)' }}
        whileTap={reduce ? undefined : { transform: `scale(${scale.choice})` }}
        transition={pressTransition}
      >
        <NavLink
          to={item.to}
          end={item.to === '/'}
          onClick={() => setMobileMenuOpen(false)}
          className={`bg-white border rounded-[16px] px-[10px] py-[12px] h-[78px] flex flex-col justify-between items-start transition-colors ${
            isActive
              ? 'border-[#141513] shadow-[0_1px_2px_rgba(20,21,19,0.06)]'
              : 'border-[#E6E4DD] hover:border-[#141513]/30'
          }`}
        >
          <div
            className={`w-[30px] h-[30px] rounded-[9px] flex items-center justify-center shrink-0 transition-colors ${
              isActive ? 'bg-[#141513] text-[#A7E344]' : 'bg-[#F7F6F2] text-[#141513]'
            }`}
          >
            <item.icon size={15} weight={isActive ? 'fill' : 'bold'} />
          </div>
          <span className="text-[12px] font-semibold text-[#141513] leading-tight truncate w-full text-left">
            {tileLabel}
          </span>
        </NavLink>
      </motion.div>
    )
  }

  return (
    <div className="fixed inset-0 flex bg-[#F4F3EF] font-sans text-[#141513] overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-[236px] bg-[#F4F3EF] border-r border-[#E6E4DD] flex-col shrink-0 h-full pt-[22px] pb-4 px-[14px] gap-[14px]">
        {/* BrandRow */}
        <div className="flex items-center gap-2.5 px-1.5 py-0.5 shrink-0">
          <BrandLogo size={30} className="shrink-0" />
          <h1 className="text-[16px] font-bold text-[#141513] tracking-[-0.02em] leading-none">
            Finance Monitor
          </h1>
        </div>

        {/* WorkspaceSwitcher */}
        <motion.button
          type="button"
          onClick={() => navigate('/wallets')}
          initial={{ transform: 'scale(1)' }}
          whileTap={reduce ? undefined : { transform: `scale(${scale.choice})` }}
          transition={pressTransition}
          className="bg-white border border-[#E6E4DD] rounded-[14px] px-[11px] py-[10px] flex items-center justify-between gap-2 shrink-0 w-full text-left hover:border-[#141513]/25 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-[9px] min-w-0">
            <div className="w-7 h-7 rounded-[8px] bg-[#141513] flex items-center justify-center shrink-0">
              <span className="text-[11px] font-bold text-[#A7E344] leading-none">
                {initials}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold text-[#141513] leading-tight truncate">
                {displayName}
              </p>
              <p className="text-[11px] text-[#8F9089] leading-tight mt-0.5 truncate">
                {wallets.length} dompet · IDR
              </p>
            </div>
          </div>
          <CaretUpDown size={14} className="text-[#8F9089] shrink-0" />
        </motion.button>

        {/* NavList */}
        <LayoutGroup id="desktop-sidebar-nav">
          <nav className="flex-1 overflow-y-auto flex flex-col gap-[2px] min-h-0 pr-0.5" aria-label="Navigasi utama">
            {mainNavItems.map(renderDesktopNavLink)}
            <div className="px-[10px] pt-3 pb-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#8F9089]">
                PERENCANAAN
              </span>
            </div>
            {planningNavItems.map(renderDesktopNavLink)}
          </nav>
        </LayoutGroup>

        {/* SidebarCloseCard & Logout */}
        <div className="flex flex-col gap-2 shrink-0">
          <div className="bg-[#141513] rounded-[16px] p-[14px] flex flex-col gap-[9px]">
            <p className="text-[12.5px] font-semibold text-[#FAFAF7] leading-tight">
              Anggaran {monthBudgetSummary.monthName}
            </p>
            <div className="w-full h-[5px] rounded-full bg-white/15 overflow-hidden">
              <motion.div
                className="h-full w-full rounded-full bg-[#A7E344]"
                initial={false}
                animate={{ transform: `translateX(${monthBudgetSummary.pct - 100}%)` }}
                transition={reduce ? { duration: 0 } : progressTransition}
              />
            </div>
            <p className="text-[11px] text-[#9B9D96] leading-snug">
              {monthBudgetSummary.totalBudget > 0
                ? `${monthBudgetSummary.pct}% terpakai · Sisa ${monthBudgetSummary.daysLeft} hari menuju tutup bulan.`
                : `Belum ada anggaran · Sisa ${monthBudgetSummary.daysLeft} hari menuju tutup bulan.`}
            </p>
          </div>

          <motion.button
            type="button"
            onClick={handleLogout}
            initial={{ transform: 'scale(1)' }}
            whileTap={reduce ? undefined : { transform: `scale(${scale.press})` }}
            transition={pressTransition}
            className="flex items-center gap-2.5 w-full px-[10px] py-2 rounded-[10px] text-[12.5px] font-medium text-[#5F605A] hover:text-[#F14E23] hover:bg-[#FFF0EB] transition-colors cursor-pointer"
          >
            <SignOut size={16} />
            <span>Keluar</span>
          </motion.button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full overflow-hidden">
        <main className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 pb-24 md:pb-6">
          <div className="max-w-[1280px] mx-auto">
            <Outlet context={{ openMobileMenu: () => setMobileMenuOpen(true) }} />
          </div>
        </main>

        {/* Mobile Floating Bottom Pill Nav (10:151) */}
        <LayoutGroup id="mobile-bottom-nav">
          <nav
            aria-label="Navigasi cepat mobile"
            className="md:hidden fixed bottom-3 left-3.5 right-3.5 z-30 pointer-events-none flex justify-center"
          >
            <div className="pointer-events-auto w-full max-w-[390px] bg-white/95 backdrop-blur-md border border-[#E6E4DD] rounded-full pl-[6px] pr-[12px] py-[5px] shadow-[0_12px_32px_rgba(20,21,19,0.16)] flex items-center justify-between">
              {bottomTabs.map((tab) => {
                const active =
                  tab.to === '/' ? location.pathname === '/' : location.pathname.startsWith(tab.to)
                const isSelected = active && !mobileMenuOpen
                return (
                  <button
                    key={tab.to}
                    type="button"
                    onClick={() => navigate(tab.to)}
                    className={`relative flex items-center gap-[5px] px-3 py-[9px] rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer ${
                      isSelected ? 'text-[#FAFAF7]' : 'text-[#5F605A] hover:text-[#141513]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="mobile-bottom-pill"
                        transition={selectionTransition}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-[#141513]"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-[5px]">
                      {isSelected && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#A7E344]" aria-hidden="true" />
                      )}
                      <span>{tab.label}</span>
                    </span>
                  </button>
                )
              })}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-expanded={mobileMenuOpen}
                className={`relative flex items-center gap-[5px] px-3 py-[9px] rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer ${
                  isMoreRoute || mobileMenuOpen ? 'text-[#FAFAF7]' : 'text-[#5F605A] hover:text-[#141513]'
                }`}
              >
                {(isMoreRoute || mobileMenuOpen) && (
                  <motion.span
                    layoutId="mobile-bottom-pill"
                    transition={selectionTransition}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-[#141513]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-[5px]">
                  {(isMoreRoute || mobileMenuOpen) && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#A7E344]" aria-hidden="true" />
                  )}
                  <span>Menu</span>
                </span>
              </button>
            </div>
          </nav>
        </LayoutGroup>
      </div>

      {/* Mobile — Menu Drawer (11 Fitur) (11:165) */}
      <ModalSheet
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="Semua Menu Finance Monitor"
        subtitle="11 fitur lengkap dari versi desktop"
        maxWidth="max-w-md"
      >
        <div className="flex flex-col gap-2.5">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#8F9089]">
            UTAMA
          </p>
          <div className="grid grid-cols-3 gap-2">
            {mobileMainItems.map(renderMobileMenuTile)}
          </div>

          <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#8F9089] pt-1">
            PERENCANAAN &amp; SISTEM
          </p>
          <div className="grid grid-cols-3 gap-2">
            {mobilePlanningItems.map(renderMobileMenuTile)}
          </div>

          <div className="pt-2 mt-1 border-t border-[#E6E4DD]">
            <motion.button
              type="button"
              onClick={handleLogout}
              initial={{ transform: 'scale(1)' }}
              whileTap={reduce ? undefined : { transform: `scale(${scale.press})` }}
              transition={pressTransition}
              className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-[14px] bg-[#FFF0EB] text-[#F14E23] hover:bg-[#FFE3D9] text-[12.5px] font-semibold transition-colors cursor-pointer"
            >
              <SignOut size={16} weight="bold" />
              <span>Keluar</span>
            </motion.button>
          </div>
        </div>
      </ModalSheet>
    </div>
  )
}
