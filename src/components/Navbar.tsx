import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  X,
  User as UserIcon,
  Bell,
  LogOut,
  ChevronDown,
  ShieldCheck,
  Stethoscope,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';

interface NavbarProps {
  currentTab: string;
  onNavigate: (tab: string, meta?: any) => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onNavigate, onOpenAuth }) => {
  const { user, logout, notifications, markNotificationRead } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const navRef = useRef<HTMLElement>(null);
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setNotifDropdownOpen(false);
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNav = (tab: string, meta?: any) => {
    onNavigate(tab, meta);
    setMobileMenuOpen(false);
    setNotifDropdownOpen(false);
    setUserMenuOpen(false);
  };

  const getDashboardTab = () => {
    if (!user) return 'dashboard-patient';
    if (user.role === 'admin') return 'dashboard-admin';
    if (user.role === 'physiotherapist') return 'dashboard-physio';
    return 'dashboard-patient';
  };

  const navItems = [
    { id: 'home', label: 'Home', match: (t: string) => t === 'home' },
    {
      id: 'services',
      label: 'Services',
      match: (t: string) => t === 'services' || t === 'service-detail',
    },
    {
      id: 'about',
      label: 'About',
      match: (t: string) => t === 'about' || t === 'how-it-works' || t === 'clinicians',
    },
    { id: 'faq', label: 'FAQ', match: (t: string) => t === 'faq' },
    { id: 'contact', label: 'Contact', match: (t: string) => t === 'contact' },
  ];

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-50 bg-white/88 backdrop-blur-md border-b border-[#E2ECEA]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-8 h-[68px]">
          {/* Zone 1: Refined Brand Wordmark (single clean line) */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-2.5 text-left group cursor-pointer focus-ring rounded-md whitespace-nowrap shrink-0"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
            >
              <rect width="28" height="28" rx="7" fill="#102A3A" />
              <path
                d="M7 15.5H10.2L12.3 10.2L15.4 18.2L17.6 13.5H21"
                stroke="#CCFBF1"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-['Plus_Jakarta_Sans'] font-bold text-[18px] tracking-[-0.025em] text-[#102A3A] whitespace-nowrap shrink-0">
              PhysioAtlas <span className="font-semibold text-[#0D9488]">2025</span>
            </span>
          </button>

          {/* Zone 2: Minimal Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = item.match(currentTab);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative py-1 text-[14px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-ring ${
                    active ? 'text-[#102A3A]' : 'text-[#64748B] hover:text-[#102A3A]'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute left-0 right-0 -bottom-[22px] h-[2px] bg-[#0D9488] transition-transform duration-200 origin-left ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Account / Sign In + Primary CTA */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            {/* Notifications when authenticated */}
            {user && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifDropdownOpen(!notifDropdownOpen);
                    setUserMenuOpen(false);
                  }}
                  className="p-2 rounded-lg text-[#64748B] hover:text-[#102A3A] hover:bg-[#F7FAF9] relative transition-colors cursor-pointer focus-ring"
                  aria-label="Notifications"
                >
                  <Bell className="w-[18px] h-[18px]" strokeWidth={1.75} />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#0D9488] rounded-full ring-2 ring-white" />
                  )}
                </button>

                {notifDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white text-[#172B3A] rounded-xl shadow-lg border border-[#E2ECEA] py-2 z-50">
                    <div className="px-4 py-2 border-b border-[#E2ECEA] flex items-center justify-between">
                      <span className="font-semibold text-xs text-[#102A3A]">Clinical Updates</span>
                      <span className="text-xs text-[#0D9488] font-medium tabular-nums">
                        {unreadCount} unread
                      </span>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#F1F5F4]">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-center text-xs text-[#64748B]">
                          No notifications yet
                        </div>
                      ) : (
                        notifications.slice(0, 5).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => markNotificationRead(n.id)}
                            className={`w-full text-left p-3 text-xs cursor-pointer hover:bg-[#F7FAF9] transition-colors ${
                              !n.read ? 'bg-[#F0FDFA]/70' : ''
                            }`}
                          >
                            <div className="font-semibold text-[#102A3A]">{n.title}</div>
                            <div className="text-[#64748B] mt-0.5 line-clamp-2">{n.message}</div>
                            <div className="text-[11px] text-[#94A3B8] mt-1 tabular-nums">
                              {new Date(n.createdAt).toLocaleDateString()}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* User Menu (when signed in) OR Sign In */}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(!userMenuOpen);
                    setNotifDropdownOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] font-semibold text-[#102A3A] hover:bg-[#F7FAF9] border border-[#E2ECEA] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-ring"
                >
                  <span className="w-6 h-6 rounded-md bg-[#102A3A] text-white flex items-center justify-center text-[11px] font-bold">
                    {user.name.charAt(0)}
                  </span>
                  <span className="max-w-[110px] truncate">{user.name.split(' ')[0]}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" strokeWidth={1.75} />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white text-[#172B3A] rounded-xl shadow-lg border border-[#E2ECEA] py-1.5 z-50">
                    <div className="px-4 py-2.5 border-b border-[#E2ECEA]">
                      <div className="font-semibold text-sm text-[#102A3A] truncate">
                        {user.name}
                      </div>
                      <div className="text-xs text-[#64748B] truncate">{user.email}</div>
                      <div className="text-[11px] text-[#0D9488] font-medium capitalize mt-0.5">
                        {user.role} portal
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleNav(getDashboardTab())}
                      className="w-full text-left px-4 py-2 text-xs font-medium text-[#102A3A] hover:bg-[#F7FAF9] flex items-center gap-2 cursor-pointer"
                    >
                      {user.role === 'admin' ? (
                        <ShieldCheck className="w-4 h-4 text-[#0D9488]" strokeWidth={1.75} />
                      ) : user.role === 'physiotherapist' ? (
                        <Stethoscope className="w-4 h-4 text-[#0D9488]" strokeWidth={1.75} />
                      ) : (
                        <UserIcon className="w-4 h-4 text-[#0D9488]" strokeWidth={1.75} />
                      )}
                      Open Dashboard
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        await logout();
                        setUserMenuOpen(false);
                        onNavigate('home');
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 flex items-center gap-2 border-t border-[#E2ECEA] mt-1 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-3.5 py-2 text-[13px] font-semibold text-[#102A3A] hover:text-[#0D9488] border border-[#E2ECEA] hover:border-[#0D9488]/40 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-ring"
              >
                Sign In
              </button>
            )}

            {/* Primary CTA */}
            <button
              type="button"
              onClick={() => handleNav('book')}
              className="px-4 py-2 bg-[#102A3A] hover:bg-[#0D9488] text-white text-[13px] font-semibold rounded-lg transition-colors duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 focus-ring shadow-2xs"
            >
              <span>Book Consultation</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          </div>

          {/* Mobile Menu Controls */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('book')}
              className="px-3 py-1.5 bg-[#102A3A] text-white rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              Book
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-[#102A3A] hover:bg-[#F7FAF9] cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-[#E2ECEA] px-4 pt-3 pb-6 space-y-1 shadow-lg">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                item.match(currentTab) ? 'bg-[#F0FDFA] text-[#0D9488]' : 'text-[#172B3A]'
              }`}
            >
              {item.label}
            </button>
          ))}

          <div className="pt-3 mt-2 border-t border-[#E2ECEA] space-y-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav(getDashboardTab())}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold bg-[#F7FAF9] text-[#102A3A] flex items-center justify-between"
                >
                  <span>My Dashboard ({user.role})</span>
                  <ArrowUpRight className="w-4 h-4 text-[#0D9488]" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    setMobileMenuOpen(false);
                    onNavigate('home');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-red-600"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth();
                }}
                className="w-full py-2.5 rounded-lg text-sm font-semibold border border-[#E2ECEA] text-[#102A3A]"
              >
                Sign In / Create Account
              </button>
            )}

            <button
              type="button"
              onClick={() => handleNav('book')}
              className="w-full py-2.5 bg-[#0D9488] text-white rounded-lg text-sm font-semibold mt-2"
            >
              Book Consultation
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
