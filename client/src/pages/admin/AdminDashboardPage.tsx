import React, { useEffect, useState } from 'react';
import {
  BedDouble,
  BookOpen,
  ClipboardList,
  ExternalLink,
  FileText,
  Image,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { authApi } from '../../api/client';
import { defaultBrandAssets } from '../../config/brandAssets';
import type { AdminUser } from '../../types/site';
import { AdminPanelSkeleton } from '../../components/common/Skeleton';
import { AdminLogin } from './AdminLogin';
import { OverviewPanel } from '../../components/admin/OverviewPanel';
import { RoomsPanel } from '../../components/admin/RoomsPanel';
import { EnquiriesPanel } from '../../components/admin/EnquiriesPanel';
import { GalleryPanel } from '../../components/admin/GalleryPanel';
import { FacilitiesPanel } from '../../components/admin/FacilitiesPanel';
import { NearbyPanel } from '../../components/admin/NearbyPanel';
import { ContentPanel } from '../../components/admin/ContentPanel';
import { StayGuideAdminPanel } from '../../components/admin/StayGuideAdminPanel';
import { SettingsPanel } from '../../components/admin/SettingsPanel';
import { ChangePasswordPanel } from '../../components/admin/ChangePasswordPanel';
import './Admin.css';

type AdminTab =
  | 'overview'
  | 'rooms'
  | 'enquiries'
  | 'gallery'
  | 'facilities'
  | 'nearby'
  | 'stayguide'
  | 'content'
  | 'settings'
  | 'security';

const NAV_ITEMS: Array<{ key: AdminTab; label: string; icon: React.ReactNode }> = [
  { key: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
  { key: 'rooms', label: 'Rooms & Inventory', icon: <BedDouble size={17} /> },
  { key: 'enquiries', label: 'Booking Enquiries', icon: <ClipboardList size={17} /> },
  { key: 'gallery', label: 'Gallery', icon: <Image size={17} /> },
  { key: 'facilities', label: 'Facilities', icon: <Sparkles size={17} /> },
  { key: 'nearby', label: 'Nearby Places', icon: <MapPin size={17} /> },
  { key: 'stayguide', label: 'Stay, Yatra & FAQ', icon: <BookOpen size={17} /> },
  { key: 'content', label: 'Website Content', icon: <FileText size={17} /> },
  { key: 'settings', label: 'Property Settings', icon: <Settings size={17} /> },
  { key: 'security', label: 'Change Password', icon: <KeyRound size={17} /> },
];

export const AdminDashboardPage: React.FC = () => {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.title = 'Owner Admin Console | Shri Dau Dada Guest House';
    const robots = document.querySelector('meta[name="robots"]');
    if (robots) robots.setAttribute('content', 'noindex, nofollow');
    authApi
      .me()
      .then((res) => setAdmin(res.admin))
      .catch(() => setAdmin(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleLogout = async () => {
    await authApi.logout().catch(() => undefined);
    setAdmin(null);
  };

  const handleLogoutAll = async () => {
    await authApi.logoutAll().catch(() => undefined);
    setAdmin(null);
  };

  if (checkingAuth) {
    return (
      <div className="admin-login-page">
        <div className="admin-login-card">
          <AdminPanelSkeleton rows={3} />
        </div>
      </div>
    );
  }

  if (!admin) {
    return <AdminLogin onSuccess={(user) => setAdmin(user)} />;
  }

  const currentNav = NAV_ITEMS.find((n) => n.key === activeTab);

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__brand">
          <img
            src={defaultBrandAssets.logoDarkSvg}
            alt="Shri Dau Dada Guest House"
            className="admin-sidebar__logo"
          />
          <button
            type="button"
            className="admin-sidebar__menu-btn"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle admin menu"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        <nav className={`admin-nav ${mobileMenuOpen ? 'is-open' : ''}`}>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`admin-nav__btn ${activeTab === item.key ? 'is-active' : ''}`}
              onClick={() => {
                setActiveTab(item.key);
                setMobileMenuOpen(false);
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className={`admin-sidebar__footer ${mobileMenuOpen ? 'is-open' : ''}`}>
          <div className="admin-user-pill">
            Signed in as <strong>{admin.name}</strong> ({admin.role})
          </div>
          <a href="/" target="_blank" rel="noopener noreferrer" className="admin-nav__btn">
            <ExternalLink size={16} />
            <span>View Public Site</span>
          </a>
          <button type="button" className="admin-nav__btn" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
          <button type="button" className="admin-nav__btn" onClick={handleLogoutAll}>
            <LogOut size={16} />
            <span>Sign Out All Devices</span>
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-topbar">
          <h1>{currentNav?.label}</h1>
          <span className="badge badge--neutral">Shri Dau Dada Guest House • 27 Rooms</span>
        </div>

        {activeTab === 'overview' && <OverviewPanel />}
        {activeTab === 'rooms' && <RoomsPanel />}
        {activeTab === 'enquiries' && <EnquiriesPanel adminRole={admin.role} />}
        {activeTab === 'gallery' && <GalleryPanel />}
        {activeTab === 'facilities' && <FacilitiesPanel />}
        {activeTab === 'nearby' && <NearbyPanel />}
        {activeTab === 'stayguide' && <StayGuideAdminPanel />}
        {activeTab === 'content' && <ContentPanel />}
        {activeTab === 'settings' && <SettingsPanel />}
        {activeTab === 'security' && <ChangePasswordPanel />}
      </main>
    </div>
  );
};
