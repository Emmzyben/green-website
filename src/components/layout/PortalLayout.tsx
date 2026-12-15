import React, { useState, useEffect, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck,
  Users,
  UserPlus,
  Stethoscope,
  BedDouble,
  Ambulance,
  Building2,
  History,
  Clock,
  UserCircle,
  Bell,
  LogOut,
  Menu,
  X,
  CheckCheck,
  Package,
  Receipt,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import { formatTripDateTime } from '../../utils/dateTime';
import { getImageUrl } from '../../utils/image';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const HOSPITAL_NAV: NavItem[] = [
  { to: '/hospital', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/hospital/bookings', label: 'Front Desk', icon: CalendarCheck },
  { to: '/hospital/patients', label: 'Patients', icon: Users },
  { to: '/hospital/admit', label: 'Admit Patient', icon: UserPlus },
  { to: '/hospital/staff', label: 'Doctors & Staff', icon: Stethoscope },
  { to: '/hospital/capacity', label: 'Bed Capacity', icon: BedDouble },
  { to: '/hospital/items', label: 'Item Management', icon: Package },
  { to: '/hospital/billing', label: 'Billing', icon: Receipt },
  { to: '/hospital/subadmins', label: 'Subadmins', icon: ShieldCheck },
  { to: '/hospital/wallet', label: 'Wallet & Payouts', icon: Wallet },
  { to: '/hospital/ambulance', label: 'Ambulance Fleet', icon: Ambulance },
  { to: '/hospital/profile', label: 'Hospital Profile', icon: Building2 },
];

const DOCTOR_NAV: NavItem[] = [
  { to: '/doctor', label: 'Checked-In Queue', icon: LayoutDashboard, end: true },
  { to: '/doctor/history', label: 'Consultations', icon: History },
  { to: '/doctor/schedule', label: 'My Schedule', icon: Clock },
  { to: '/doctor/wallet', label: 'Wallet & Payouts', icon: Wallet },
  { to: '/doctor/profile', label: 'Profile & Hospitals', icon: UserCircle },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Hospitals & Approvals', icon: Building2, end: true },
  { to: '/admin/items', label: 'Item & Price Catalog', icon: Package },
];

interface NotificationItem {
  id: number;
  title: string;
  message?: string;
  body?: string;
  is_read: number | boolean;
  created_at: string;
}

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [profileInfo, setProfileInfo] = useState<{
    name: string;
    subtitle: string;
    imageUrl: string | null;
  }>({
    name: user?.role === 'provider' ? 'Hospital Admin' : 'Doctor',
    subtitle: user?.role === 'provider' ? 'Facility' : 'Medical Practitioner',
    imageUrl: null,
  });

  const isHospital = user?.role === 'provider';
  const isAdmin = user?.role === 'admin';
  const navItems = isAdmin ? ADMIN_NAV : isHospital ? HOSPITAL_NAV : DOCTOR_NAV;

  useEffect(() => {
    if (isHospital) {
      api
        .get('/providers/application')
        .then((res) => {
          if (res.data?.success && res.data.data) {
            const d = res.data.data;
            setProfileInfo({
              name: d.facility_name || 'Hospital Admin',
              subtitle: d.facility_type || 'Hospital',
              imageUrl: getImageUrl(d.facility_images?.[0]),
            });
          }
        })
        .catch(() => { });
    } else {
      api
        .get('/doctors/profile')
        .then((res) => {
          if (res.data?.success && res.data.data) {
            const d = res.data.data;
            setProfileInfo({
              name: d.full_name ? `Dr. ${d.full_name}` : 'Doctor',
              subtitle: d.specialty || 'Physician',
              imageUrl: getImageUrl(d.image_url),
            });
          }
        })
        .catch(() => { });
    }
  }, [isHospital]);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      if (res.data?.success) {
        const raw = res.data.data;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.notifications)
            ? raw.notifications
            : [];
        setNotifications(list);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 30000);
    return () => clearInterval(timer);
  }, [fetchNotifications]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/mark-all-read');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // ignore
    }
  };

  const markOneRead = async (id: number) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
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
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${isActive
                  ? 'bg-white/18 backdrop-blur-md text-white border border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_12px_rgba(0,0,0,0.15)]'
                  : 'text-emerald-100/90 hover:bg-white/10 hover:text-white border border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'text-white' : 'text-emerald-300/80'
                      }`}
                  />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer user + logout */}
      <div className="border-t border-slate-100 p-4">

        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-transparent flex">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:fixed lg:inset-y-0 ${desktopSidebarOpen ? 'lg:flex' : 'lg:hidden'} lg:w-64 lg:flex-col z-30`}>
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
              className="absolute top-4 right-3 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className={`flex-1 flex flex-col ${desktopSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'} min-w-0 transition-all duration-200`}>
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
              <span>
                {isAdmin
                  ? 'Platform Admin Portal'
                  : isHospital
                    ? 'Hospital Operations Portal'
                    : 'Doctor Clinical Portal'}
              </span>
            </div>
          </div>

          <div className="relative flex items-center gap-3">
            <button
              onClick={() => setNotifOpen((v) => !v)}
              className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#00A86B] px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate(isHospital ? '/hospital/profile' : '/doctor/profile')}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 hover:border-[#A7F3D0] hover:bg-[#ECFDF5]/40 transition-colors cursor-pointer"
              title={isHospital ? 'Open Hospital Profile' : 'Open Doctor Profile'}
            >
              {profileInfo.imageUrl ? (
                <img
                  src={profileInfo.imageUrl}
                  alt={profileInfo.name}
                  className="h-7 w-7 rounded-full object-cover border border-[#A7F3D0]"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ECFDF5] text-xs font-extrabold text-[#00A86B] border border-[#A7F3D0]">
                  {profileInfo.name.replace(/^Dr\.\s*/i, '').charAt(0).toUpperCase() || 'U'}
                </div>
              )}
              <div className="hidden sm:block text-left leading-tight pr-1">
                <p className="text-xs font-bold text-slate-900 max-w-36 truncate">
                  {profileInfo.name}
                </p>
                <p className="text-[10px] font-medium text-slate-500 max-w-36 truncate">
                  {profileInfo.subtitle}
                </p>
              </div>
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <span className="text-sm font-bold text-slate-900">Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllRead}
                      className="flex items-center gap-1 text-xs font-semibold text-[#00A86B] hover:text-[#008F5B] cursor-pointer"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No notifications yet
                    </div>
                  ) : (
                    notifications.slice(0, 15).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => !n.is_read && markOneRead(n.id)}
                        className={`w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 cursor-pointer ${!n.is_read ? 'bg-[#ECFDF5]/60' : 'bg-white'
                          }`}
                      >
                        <p className="text-xs font-bold text-slate-900">{n.title}</p>
                        <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                          {n.message || n.body}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          {formatTripDateTime(n.created_at)}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
