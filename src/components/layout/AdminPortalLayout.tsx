import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Building2,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Users,
  Package,
  Layers,
  Menu,
  X,
  Ambulance,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';

const navigation = [
  { view: 'overview', label: 'Platform overview', icon: LayoutDashboard },
  { view: 'applications', label: 'Review applications', icon: Building2 },
  { view: 'hospitals', label: 'Hospital Tiers', icon: Layers },
  { view: 'items', label: 'Item & Price Catalog', icon: Package },
  { view: 'ambulances', label: 'Ambulance Management', icon: Ambulance },
  { view: 'wallet', label: 'Wallet & Payouts', icon: Wallet },
  { view: 'directory', label: 'Platform directories', icon: Users },
  { view: 'users', label: 'Accounts', icon: Users },
  { view: 'operations', label: 'Operations', icon: Activity },
  { view: 'subadmins', label: 'Subadmins', icon: ShieldCheck },
];

export default function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const activeView = new URLSearchParams(location.search).get('view') || 'overview';
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [permissionError, setPermissionError] = useState('');

  useEffect(() => {
    if (user?.role === 'admin') {
      setPermissions(['hospital_review', 'ambulance_review', 'account_status', 'catalog_manage']);
      return;
    }
    if (user?.role !== 'subadmin') return;
    api.get('/admin/me/permissions')
      .then((response) => {
        if (!response.data?.success || !Array.isArray(response.data.data?.permissions)) {
          throw new Error(response.data?.message || 'Permissions could not be loaded.');
        }
        setPermissions(response.data.data.permissions);
      })
      .catch((error: any) => {
        setPermissionError(error?.response?.data?.message || error?.message || 'Permissions could not be loaded.');
      });
  }, [user?.role]);

  const visibleNavigation = navigation.filter((item) => {
    if (user?.role === 'admin') return true;
    if (user?.role !== 'subadmin') return false;
    if (item.view === 'applications') return permissions.includes('hospital_review') || permissions.includes('ambulance_review');
    if (item.view === 'hospitals') return permissions.includes('hospital_review');
    if (item.view === 'items') return permissions.includes('catalog_manage');
    if (item.view === 'ambulances') return permissions.includes('ambulance_review');
    if (item.view === 'users') return permissions.includes('account_status');
    return false;
  });

  const signOut = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const SidebarContent = () => (
    <div className="relative flex h-full flex-col overflow-hidden bg-gradient-to-b from-[#065F46] via-[#064E3B] to-[#022C22] text-white border-r border-emerald-300/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-35"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 900' preserveAspectRatio='none'%3E%3Cpath fill='rgba(255,255,255,0.08)' d='M0,160 C90,220 210,100 300,170 L300,0 L0,0 Z'/%3E%3Cpath fill='rgba(16,185,129,0.14)' d='M0,660 C110,580 190,740 300,640 L300,900 L0,900 Z'/%3E%3Cpath fill='none' stroke='rgba(255,255,255,0.16)' stroke-width='1.5' d='M0,380 C100,320 200,450 300,370'/%3E%3Cpath fill='none' stroke='rgba(167,243,208,0.15)' stroke-width='1.5' d='M0,430 C110,370 210,500 300,420'/%3E%3C/svg%3E")`,
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-black/20" />

      {/* Brand */}
      <div className="relative z-10 flex h-16 items-center gap-2.5 px-6 border-b border-white/15">
        <img
          src="/logo.png"
          alt="Green"
          className="h-10 w-auto rounded-lg bg-white/95 px-2 py-1 object-contain"
        />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 flex-1 space-y-1 px-3 py-4 overflow-y-auto">
        {user?.role === 'subadmin' && permissionError && (
          <p role="alert" className="px-3 py-2 text-xs text-red-200">{permissionError}</p>
        )}
        {visibleNavigation.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.view;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => {
                navigate(`/admin?view=${item.view}`);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                isActive
                  ? 'bg-white/18 backdrop-blur-md text-white border border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_12px_rgba(0,0,0,0.15)]'
                  : 'text-emerald-100/90 hover:bg-white/10 hover:text-white border border-transparent'
              }`}
            >
              <Icon
                className={`h-4.5 w-4.5 shrink-0 ${
                  isActive ? 'text-white' : 'text-emerald-300/80'
                }`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Footer / User */}
      <div className="relative z-10 border-t border-white/15 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-white flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
              {user?.role === 'subadmin' ? 'Platform Subadmin' : 'Platform Admin'}
            </p>
            <p className="truncate text-[11px] text-emerald-200/80">{user?.email || 'admin'}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="rounded-lg p-2 text-emerald-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-transparent flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:fixed lg:inset-y-0 ${
          desktopSidebarOpen ? 'lg:flex' : 'lg:hidden'
        } lg:w-64 lg:flex-col z-30`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative w-64 max-w-xs h-full z-10">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-3 z-20 rounded-lg p-1.5 text-white/80 hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div
        className={`flex-1 flex flex-col ${
          desktopSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
        } min-w-0 transition-all duration-200`}
      >
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/60 bg-white/70 backdrop-blur-xl shadow-xs px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              onClick={() => setDesktopSidebarOpen((v) => !v)}
              className="hidden lg:inline-flex rounded-lg p-2 text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label={desktopSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
              title={desktopSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="inline-block h-2 w-2 rounded-full bg-[#00A86B]" />
              <span>Platform Control Portal</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-10 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
