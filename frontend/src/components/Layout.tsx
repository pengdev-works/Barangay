import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  ClipboardList,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareWarning,
  ShieldAlert,
  Users,
  UserCheck,
  BarChart3,
  History,
  Bell,
  X,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ApiResponse, UserRole } from '../@types';
import { apiClient } from '../api/client';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    roles: ['MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF', 'RESIDENT'],
  },
  {
    to: '/barangays',
    label: 'Barangays',
    icon: Building2,
    roles: ['MUNICIPAL_ADMIN'],
  },
  {
    to: '/officials',
    label: 'Officials & Users',
    icon: UserCog,
    roles: ['MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN'],
  },
  {
    to: '/residents',
    label: 'Residents',
    icon: Users,
    roles: ['BARANGAY_CAPTAIN', 'BARANGAY_STAFF'],
  },
  {
    to: '/households',
    label: 'Households',
    icon: Home,
    roles: ['BARANGAY_CAPTAIN', 'BARANGAY_STAFF'],
  },
  {
    to: '/requests',
    label: 'Certificate Requests',
    icon: FileText,
    roles: ['BARANGAY_CAPTAIN', 'BARANGAY_STAFF', 'RESIDENT'],
  },
  {
    to: '/document-types',
    label: 'Document Types',
    icon: ClipboardList,
    roles: ['BARANGAY_CAPTAIN', 'BARANGAY_STAFF'],
  },
  {
    to: '/complaints',
    label: 'Complaints',
    icon: MessageSquareWarning,
    roles: ['BARANGAY_CAPTAIN', 'BARANGAY_STAFF', 'RESIDENT'],
  },
  {
    to: '/blotter',
    label: 'Blotter Records',
    icon: ShieldAlert,
    roles: ['BARANGAY_CAPTAIN', 'BARANGAY_STAFF'],
  },
  {
    to: '/announcements',
    label: 'Announcements',
    icon: Megaphone,
    roles: ['MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF', 'RESIDENT'],
  },
  {
    to: '/reports',
    label: 'Reports',
    icon: BarChart3,
    roles: ['MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF'],
  },
  {
    to: '/audit-logs',
    label: 'Audit Logs',
    icon: History,
    roles: ['MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF'],
  },
  {
    to: '/profile',
    label: 'My Account',
    icon: UserCheck,
    roles: ['MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF', 'RESIDENT'],
  },
];

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    apiClient
      .get<ApiResponse<{ unreadCount: number }>>('/notifications', { params: { limit: 1 } })
      .then((res) => setUnreadCount(res.data.data?.unreadCount ?? 0))
      .catch(() => {});
  }, [user?.id, location.pathname]);

  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-slate-50 overflow-x-hidden">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 bg-[#0c2240] text-white flex flex-col border-r border-blue-950/60 shadow-lg transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <Link to="/dashboard" className="flex items-center gap-3">
            <img
              src="/lapaz-logo.jpg"
              alt="Municipality of La Paz Seal"
              className="w-10 h-10 rounded-full object-cover bg-white p-0.5 shadow shrink-0 ring-2 ring-amber-400/50"
            />
            <div>
              <div className="text-sm font-bold tracking-wide text-white">La Paz BMIS</div>
              <div className="text-[11px] text-amber-300/90 font-medium">La Paz, Abra</div>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-blue-200 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-blue-700/90 text-white shadow-xs border-l-4 border-amber-400 pl-2'
                      : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 bg-[#091a32]/60 text-xs text-blue-200">
          <div className="flex items-center gap-2.5">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={`${user.firstName} ${user.lastName}`}
                className="w-9 h-9 rounded-full object-cover border border-amber-400 shrink-0 bg-white"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-white/15 border border-amber-400/70 flex items-center justify-center text-xs font-bold text-white shrink-0">
                {`${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="font-semibold text-white truncate">
                {user.firstName} {user.lastName}
              </div>
              <div className="mt-0.5 text-amber-300/90 text-[11px] font-medium">
                {user.role.replace(/_/g, ' ')}
              </div>
            </div>
          </div>
          {user.barangay && <div className="mt-1.5 truncate text-blue-200/80">{user.barangay.name}</div>}
          <button
            onClick={handleLogout}
            className="mt-3 w-full flex items-center justify-center gap-2 rounded-lg bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-medium text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-3 sm:px-4 lg:px-8 min-h-16 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-slate-900 truncate">
                <span className="sm:hidden">La Paz BMIS — Abra</span>
                <span className="hidden sm:inline">
                  Municipality of La Paz, Abra — Barangay Management &amp; Information System
                </span>
              </h1>
              <p className="text-xs text-slate-500 truncate">
                {user.barangay ? `Barangay: ${user.barangay.name}` : 'Municipal Administration Portal'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/notifications"
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0f294a] relative transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold flex items-center justify-center shadow-xs">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-4 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
