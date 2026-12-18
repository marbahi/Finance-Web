import { useState, useEffect } from 'react'
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import BrandLogo from './BrandLogo'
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
  List,
  X,
  House,
} from '@phosphor-icons/react'

const mainNavItems = [
  { to: '/', label: 'Dashboard', icon: ChartPieSlice },
  { to: '/transactions', label: 'Transaksi', icon: ArrowsLeftRight },
  { to: '/wallets', label: 'Dompet', icon: Wallet },
  { to: '/categories', label: 'Kategori', icon: Folder },
  { to: '/budgets', label: 'Anggaran', icon: Target },
  { to: '/debts', label: 'Hutang / Piutang', icon: HandCoins },
  { to: '/goals', label: 'Target', icon: Trophy },
]

const planningNavItems = [
  { to: '/recurring', label: 'Berulang', icon: Repeat },
  { to: '/templates', label: 'Template', icon: FileText },
  { to: '/reports', label: 'Laporan', icon: ChartLine },
  { to: '/settings', label: 'Pengaturan', icon: GearSix },
]

const navItems = [...mainNavItems, ...planningNavItems]
const pageTitles = Object.fromEntries(navItems.map((item) => [item.to, item.label]))

const bottomTabs = [
  { to: '/', label: 'Home', icon: House },
  { to: '/transactions', label: 'Catat', icon: ArrowsLeftRight },
  { to: '/wallets', label: 'Dompet', icon: Wallet },
  { to: '/budgets', label: 'Budget', icon: Target },
]

export default function Layout() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  const currentTitle = pageTitles[location.pathname] || 'Finance Monitor'
  const isMoreRoute = !bottomTabs.some((t) => (t.to === '/' ? location.pathname === '/' : location.pathname.startsWith(t.to)))

  const renderNavLink = (item) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.to === '/'}
      className={({ isActive }) =>
        `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
          isActive
            ? 'bg-gray-900 text-white font-semibold shadow-sm'
            : 'text-[#6B6961] hover:text-[#141513] hover:bg-[#ECEAE4]/70 font-medium'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <item.icon size={17} weight={isActive ? 'fill' : 'regular'} className={isActive ? 'text-[#A7E344]' : ''} />
          <span>{item.label}</span>
        </>
      )}
    </NavLink>
  )

  const sidebarContent = (
    <>
      <div className="px-4 pt-5 pb-4 flex items-center justify-between border-b border-[#E6E4DD]">
        <div className="flex items-center gap-2.5">
          <BrandLogo size={32} className="shrink-0" />
          <h1 className="text-base font-bold text-[#141513] tracking-tight">
            Finance Monitor
          </h1>
        </div>
        <button
          onClick={() => setSidebarOpen(false)}
          className="p-1.5 text-[#6B6961] hover:text-[#141513] rounded-lg md:hidden"
          aria-label="Tutup menu"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        <div className="space-y-0.5">
          {mainNavItems.map(renderNavLink)}
        </div>
        <div className="pt-3 pb-1 px-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9E9C93]">
            Perencanaan
          </span>
        </div>
        <div className="space-y-0.5">
          {planningNavItems.map(renderNavLink)}
        </div>
      </nav>

      <div className="p-3 border-t border-[#E6E4DD]">
        <button
          onClick={handleLogout}
          className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-[13px] font-medium text-[#6B6961] hover:text-[#F14E23] hover:bg-[#F14E23]/10 transition-colors"
        >
          <SignOut size={17} />
          <span>Keluar</span>
        </button>
      </div>
    </>
  )

  return (
    <div className="fixed inset-0 flex bg-[#F4F3EF] font-sans text-[#141513] overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-60 bg-[#F4F3EF] border-r border-[#E6E4DD] flex-col shrink-0 h-full">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar drawer */}
      <div
        className={`fixed inset-0 z-40 md:hidden transition-opacity duration-300 ease-in-out ${
          sidebarOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
        }`}
      >
        <div
          className="absolute inset-0 bg-[#141513]/45 backdrop-blur-[2px]"
          onClick={() => setSidebarOpen(false)}
        />
        <aside
          className={`absolute top-0 left-0 w-64 bg-[#F4F3EF] h-full flex flex-col shadow-2xl border-r border-[#E6E4DD] transition-transform duration-300 ease-in-out ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {sidebarContent}
        </aside>
      </div>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full overflow-hidden">
        {/* Mobile top bar */}
        <div className="md:hidden h-14 flex items-center justify-between px-4 border-b border-[#E6E4DD] bg-[#F4F3EF]/95 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={30} className="shrink-0" />
            <span className="text-sm font-bold text-[#141513] tracking-tight">
              {currentTitle}
            </span>
          </div>
          <button
            onClick={() => setSidebarOpen(true)}
            className="w-9 h-9 rounded-full bg-white border border-[#E6E4DD] flex items-center justify-center text-[#141513] hover:bg-[#ECEAE4] transition-colors"
            aria-label="Buka menu"
          >
            <List size={18} />
          </button>
        </div>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 pb-24 md:pb-6">
          <div className="max-w-[1280px] mx-auto">
            <Outlet />
          </div>
        </main>

        {/* Mobile Floating Bottom Navigation */}
        <div className="md:hidden fixed bottom-3 left-3.5 right-3.5 z-20 pointer-events-none">
          <div className="pointer-events-auto bg-white/95 backdrop-blur-md border border-[#E6E4DD] rounded-full px-2 py-1.5 shadow-[0_10px_30px_-6px_rgba(20,21,19,0.14)] flex items-center justify-between">
            {bottomTabs.map((tab) => {
              const active = tab.to === '/' ? location.pathname === '/' : location.pathname.startsWith(tab.to)
              return (
                <button
                  key={tab.to}
                  type="button"
                  onClick={() => navigate(tab.to)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[#141513] text-white'
                      : 'text-[#6B6961] hover:text-[#141513]'
                  }`}
                >
                  {active && <span className="w-1.5 h-1.5 rounded-full bg-[#A7E344]" />}
                  <span>{tab.label}</span>
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                isMoreRoute
                  ? 'bg-[#141513] text-white'
                  : 'text-[#6B6961] hover:text-[#141513]'
              }`}
            >
              {isMoreRoute && <span className="w-1.5 h-1.5 rounded-full bg-[#A7E344]" />}
              <span>Menu</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
