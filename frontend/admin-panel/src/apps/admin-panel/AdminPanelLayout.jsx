import { Suspense, useState, useEffect, useRef, useCallback } from "react";
import { Outlet, NavLink, Link, useNavigate, useLocation } from "react-router";
import {
  Inbox,
  LayoutDashboard,
  Bell,
  Smartphone,
  FileSpreadsheet,
  Truck,
  Receipt,
  FileText,
  LogOut,
  ShieldCheck,
  PanelLeft,
  X,
  Settings,
  Users,
  TrendingUp,
  Menu,
  Search,
  Headphones,
} from "lucide-react";
import { useAuth } from "../../store/AuthContext";
import { companyConfig } from "../../configs/company.config";
import ThemeToggle from "./shared/components/ThemeToggle";
import CommandPalette from "./shared/components/CommandPalette";
import { useGetLeadsQuery } from "../../store/apiSlices/leadsApiSlice";
import { useGetJobsQuery } from "../../store/apiSlices/jobsApiSlice";
import AppExperience from "../../pwa/AppExperience";
import Loader from "./shared/components/Loader";

const AdminPanelLayout = () => {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Desktop sidebar toggle: expanded (w-64) vs collapsed icon rail (w-16)
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(() => {
    return localStorage.getItem("admin_sidebar_open") !== "false";
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const drawerRef = useRef(null);
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previous = document.activeElement;
    const drawer = drawerRef.current;
    const focusable = () => [...drawer.querySelectorAll('a[href], button:not([disabled])')];
    focusable()[0]?.focus();
    const onKey = event => {
      if (event.key === "Escape") { event.preventDefault(); setMobileMenuOpen(false); }
      if (event.key === "Tab") {
        const items = focusable(), first = items[0], last = items.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    const onResize = () => { if (window.innerWidth >= 768) setMobileMenuOpen(false); };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => { document.removeEventListener("keydown", onKey); window.removeEventListener("resize", onResize); previous?.focus(); };
  }, [mobileMenuOpen]);

  // Live queries for navigation notification badges
  const { data: leads = [] } = useGetLeadsQuery("all", { pollingInterval: 60000, skipPollingIfUnfocused: true, refetchOnFocus: true, refetchOnReconnect: true });
  const { data: jobs = [] } = useGetJobsQuery({});
  const newLeadsCount = leads.filter((l) => l.status === "new").length;
  const activeJobsCount = jobs.filter((j) => j.status === "scheduled" || j.status === "in_transit").length;

  const toggleDesktopSidebar = useCallback(() => {
    setDesktopSidebarOpen((prev) => {
      const next = !prev;
      localStorage.setItem("admin_sidebar_open", String(next));
      return next;
    });
  }, []);

  const handleToggle = useCallback(() => {
    if (window.innerWidth < 768) {
      setMobileMenuOpen((prev) => !prev);
    } else {
      toggleDesktopSidebar();
    }
  }, [toggleDesktopSidebar]);

  // Keyboard shortcut Ctrl+B (sidebar) and Ctrl+K (command palette)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        handleToggle();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleToggle]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navSections = [
    {
      title: "Overview",
      items: [
        { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
      ],
    },
    {
      title: "Sales Pipeline",
      items: [
        { to: "/leads", label: "Leads", icon: Inbox },
        { to: "/customers", label: "Customers", icon: Users },
        { to: "/quotes", label: "Quotes", icon: FileSpreadsheet },
      ],
    },
    {
      title: "Operations & Fleet",
      items: [
        { to: "/jobs", label: "Jobs", icon: Truck },
        { to: "/fleet", label: "Fleet", icon: Truck },
        { to: "/team", label: "Team", icon: Users },
      ],
    },
    {
      title: "Finance & Accounts",
      items: [
        { to: "/finance", label: "Finance", icon: TrendingUp },
        { to: "/invoices", label: "Invoices", icon: Receipt },
        { to: "/bilties", label: "Bilty (LR)", icon: FileText },
      ],
    },
    {
      title: "Configuration",
      items: [
        { to: "/settings", label: "Settings", icon: Settings },
        { to: "/app", label: "App & notifications", icon: Smartphone },
      ],
    },
    {
      title: "Customer care",
      items: [{ to: "/support", label: "Contact & Support", icon: Headphones }],
    },
  ];


  return (
    <div className="admin-shell admin-ambient h-dvh overflow-hidden bg-slate-50/70 dark:bg-slate-950/70 flex flex-row font-sans text-slate-800 dark:text-slate-100 antialiased selection:bg-brand-600 selection:text-white transition-colors duration-300">
      {/* Desktop Left-Docked Sidebar (Smooth transition between Expanded w-64 and Icon Rail w-16) */}
      <aside
        className={`hidden md:flex flex-col bg-white dark:bg-slate-900 h-[calc(100dvh-2rem)] my-4 ml-4 rounded-[24px] overflow-hidden shrink-0 z-40 shadow-xl shadow-slate-900/10 transition-all duration-300 ease-in-out ${
          desktopSidebarOpen ? "w-64" : "w-20"
        }`}
      >
        {/* Brand and sidebar toggle */}
        <div className={`px-3 flex gap-2 items-center shrink-0 overflow-hidden ${desktopSidebarOpen ? "h-16" : "h-24 flex-col justify-center"}`}>
          <div className={`flex items-center gap-3 min-w-0 ${desktopSidebarOpen ? "flex-1" : "mx-auto justify-center"}`}>
            <div className="relative shrink-0">
              <img
                src={companyConfig.logo.icon}
                alt="Logo"
                className="w-9 h-9 rounded-xl object-contain bg-brand-50 dark:bg-brand-950 border border-brand-100 dark:border-brand-800 p-1 shadow-2xs"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></span>
            </div>
            {desktopSidebarOpen && (
              <div className="min-w-0 overflow-hidden">
                <h1 className="text-[12px] font-bold text-slate-900 dark:text-slate-100 leading-tight line-clamp-2" title={companyConfig.name}>
                  {companyConfig.name}
                </h1>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={toggleDesktopSidebar}
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-brand-50 dark:hover:bg-brand-950 hover:text-brand-600 dark:hover:text-brand-300 focus-visible:outline-2 focus-visible:outline-brand-500 shrink-0 cursor-pointer"
            title={desktopSidebarOpen ? "Collapse sidebar (Ctrl+B)" : "Expand sidebar (Ctrl+B)"}
            aria-label={desktopSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={desktopSidebarOpen}
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Sections */}
        <div className="sidebar-navigation flex-1 min-h-0 overflow-y-auto no-scrollbar px-3 py-2 flex flex-col justify-between gap-2 overflow-x-hidden">
          {navSections.map((sec, sIdx) => (
            <div key={sIdx} className="sidebar-navigation-section shrink-0 space-y-1">
              {desktopSidebarOpen && (
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider px-3 pt-1 pb-0.5">
                  {sec.title}
                </div>
              )}
              {sec.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    title={!desktopSidebarOpen ? item.label : undefined}
                    className={({ isActive }) =>
                      `relative flex items-center rounded-xl font-medium text-[13px] transition-all group ${
                        desktopSidebarOpen
                          ? "px-3 py-1.5 gap-2.5"
                          : "w-9 h-9 justify-center mx-auto"
                      } ${
                        isActive
                          ? "sidebar-menu-active font-semibold"
                          : "text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-brand-950 hover:text-brand-600 dark:hover:text-brand-300"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 transition-transform group-hover:scale-110 ${
                            isActive ? "text-brand-600 dark:text-brand-300 drop-shadow-xs" : "text-slate-400 group-hover:text-brand-600 dark:group-hover:text-brand-300"
                          }`}
                        />
                        {desktopSidebarOpen && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>

        {/* User / Session Profile Footer */}
        <div className="p-2.5 mt-auto shrink-0">
          {desktopSidebarOpen ? (
            <div className="flex items-center justify-between gap-2 p-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-brand-600 text-white font-bold text-xs flex items-center justify-center uppercase shrink-0 shadow-xs">
                  {(admin?.username || "A")[0]}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate leading-tight">
                    {admin?.username || "Account"}
                  </p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950 p-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                title="Sign Out"
                aria-label="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-1">
              <div
                className="w-9 h-9 rounded-full bg-brand-600 text-white font-bold text-xs flex items-center justify-center uppercase shadow-xs cursor-default"
                title={`Logged in as ${admin?.username || "Account"}`}
              >
                {(admin?.username || "A")[0]}
              </div>
              <button
                onClick={handleLogout}
                className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950 p-2 rounded-xl transition-colors cursor-pointer"
                title="Sign Out"
                aria-label="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Slide-out Menu */}
          <div ref={drawerRef} role="dialog" aria-modal="true" aria-label="Navigation menu" className="relative flex flex-col w-72 max-w-[80vw] bg-white dark:bg-slate-900 h-full rounded-r-[24px] overflow-hidden shadow-2xl z-10">
            <div className="h-16 px-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={companyConfig.logo.icon}
                  alt="Logo"
                  className="w-9 h-9 rounded-xl object-contain bg-brand-50 dark:bg-brand-950 border border-brand-100 dark:border-brand-800 p-1 shadow-xs shrink-0"
                />
                <div className="min-w-0">
                  <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight truncate" title={companyConfig.name}>
                    {companyConfig.name}
                  </h2>
                  <p className="text-[10px] text-slate-400 font-medium">Account Panel</p>
                </div>
              </div>
              <button
                aria-label="Close navigation"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {navSections.map((sec, sIdx) => (
                <div key={sIdx} className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 pt-1">
                    {sec.title}
                  </div>
                  {sec.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={() => setMobileMenuOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3 py-2 rounded-xl font-medium text-sm transition-all ${
                            isActive
                              ? "sidebar-menu-active font-semibold"
                              : "text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-brand-950 hover:text-brand-600 dark:hover:text-brand-300"
                          }`
                        }
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Mobile Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{admin?.username || "Account"}</span>
              </div>
              <button
                onClick={handleLogout}
                className="text-xs text-rose-600 dark:text-rose-300 hover:text-rose-700 dark:hover:text-rose-300 font-semibold flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div inert={mobileMenuOpen} className="admin-workspace flex-1 flex flex-col h-dvh min-w-0 overflow-hidden relative z-10">
        {/* Open header shares the workspace surface. */}
        <header className="admin-app-header shrink-0 bg-transparent pt-5 pb-2 sm:pt-7 sm:pb-3 lg:pt-8 flex items-center z-30">
          <div className="w-full max-w-[84rem] mx-auto px-3 sm:px-5 lg:px-8 flex flex-wrap items-center justify-between gap-x-4 gap-y-4">
            {/* Left: Sidebar toggle */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                onClick={handleToggle}
                className="md:hidden p-1.5 sm:p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer shrink-0"
                title={desktopSidebarOpen ? "Collapse to icon rail (Ctrl+B)" : "Expand sidebar (Ctrl+B)"}
                aria-label="Toggle navigation sidebar"
              >
                <PanelLeft className="w-5 h-5 text-slate-700 dark:text-slate-200 hover:text-brand-600 dark:hover:text-brand-300 transition-colors" />
              </button>


            </div>

            <div className="md:hidden min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-widest text-brand-600 dark:text-brand-300">Om Rudra Admin</p><p className="text-base font-bold truncate">{location.pathname.startsWith("/app") ? "App & notifications" : navSections.flatMap(section => section.items).find(item => (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)))?.label || "Workspace"}</p></div>
            {/* Right: Action & User Info */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 ml-auto">
              {/* Global Quick Search Button */}
              <button
                onClick={() => setCommandPaletteOpen(true)}
                className="hidden sm:flex items-center gap-2.5 min-w-48 lg:min-w-56 px-4 py-2.5 rounded-full text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100 shadow-2xs cursor-pointer transition-colors"
                title="Quick Search (Ctrl+K)"
              >
                <Search className="w-3.5 h-3.5 text-slate-400" />
                <span>Search</span>
                <kbd className="ml-auto text-[10px] font-mono bg-white dark:bg-slate-900 px-1.5 py-0.2 rounded border border-slate-200 dark:border-slate-700 text-slate-400">Ctrl K</kbd>
              </button>

              <button
                onClick={() => setCommandPaletteOpen(true)}
                className="sm:hidden p-1.5 text-slate-600 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-300 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Quick Search (Ctrl+K)"
                aria-label="Quick Search"
              >
                <Search className="w-4 h-4" />
              </button>

              <Link to="/app" className="admin-app-alert-button" aria-label="App and notification settings" title="App & notifications"><Bell size={19} /></Link>
              <ThemeToggle />
              <div
                className="w-10 h-10 rounded-full bg-brand-600 text-white font-bold text-xs flex items-center justify-center uppercase shadow-2xs shrink-0"
                role="img"
                aria-label={`Profile: ${admin?.username || "Account"}`}
                title={admin?.username || "Account"}
              >
                {(admin?.username || "A")[0]}
              </div>
            </div>
          </div>
        </header>

        <AppExperience />
        {/* Content Area (Fluid & Responsive with optimized mobile padding) */}
        <main className="admin-content flex-1 overflow-y-auto w-full p-3 sm:p-5 lg:p-8 pb-20 sm:pb-24 md:pb-12">
          <div className="w-full max-w-7xl mx-auto">
            <Suspense fallback={<Loader message="Opening workspace…" />}><Outlet /></Suspense>
          </div>
        </main>
      </div>

      {/* Global Command Palette Modal */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />

      {/* Mobile Bottom Navigation Bar (5 thumb-accessible destinations) */}
      <nav inert={mobileMenuOpen} aria-label="Mobile navigation" className="admin-bottom-nav md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-700 shadow-lg px-2 py-1 pb-[max(env(safe-area-inset-bottom),0.35rem)]">
        <div className="grid grid-cols-5 gap-0.5 text-center">
          {[
            { to: "/", label: "Home", icon: LayoutDashboard, end: true },
            { to: "/leads", label: "Leads", icon: Inbox, badge: newLeadsCount },
            { to: "/jobs", label: "Jobs", icon: Truck, dot: activeJobsCount > 0 },
            { to: "/finance", label: "Finance", icon: TrendingUp },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center py-1 rounded-xl transition-all outline-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${
                    isActive
                      ? "text-brand-600 dark:text-brand-300 font-bold"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className={`p-1 rounded-xl transition-colors relative ${isActive ? "bg-brand-50 dark:bg-brand-950" : ""}`}>
                      <Icon className="w-5 h-5" />
                      {item.badge > 0 && (
                        <span className="absolute -top-1 -right-1 px-1.5 py-0.2 bg-rose-500 text-white text-[9px] font-bold rounded-full shadow-2xs">
                          {item.badge}
                        </span>
                      )}
                      {item.dot && (
                        <span className="absolute top-0.5 right-0.5 w-2 h-2 bg-brand-600 rounded-full border border-white"></span>
                      )}
                    </div>
                    <span className="text-[10px] tracking-tight leading-none mt-0.5">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}

          {/* 5th Tab: More / Drawer Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all outline-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 cursor-pointer ${
              ["/customers", "/fleet", "/team", "/invoices", "/bilties", "/settings", "/support", "/app"].some((p) => location.pathname.startsWith(p))
                ? "text-brand-600 dark:text-brand-300 font-bold"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100"
            }`}
          >
            <div
              className={`p-1 rounded-xl transition-colors relative ${
                ["/customers", "/fleet", "/team", "/invoices", "/bilties", "/settings", "/support", "/app"].some((p) => location.pathname.startsWith(p))
                  ? "bg-brand-50 dark:bg-brand-950"
                  : ""
              }`}
            >
              <Menu className="w-5 h-5" />
              {["/customers", "/fleet", "/team", "/invoices", "/bilties", "/settings", "/support", "/app"].some((p) => location.pathname.startsWith(p)) && (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-brand-600"></span>
              )}
            </div>
            <span className="text-[10px] tracking-tight leading-none mt-0.5">More</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default AdminPanelLayout;
