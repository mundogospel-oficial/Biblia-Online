import { useState, useRef, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Sparkles, Home, Search, Heart, Bot, Calendar, User, Settings, LogOut, LogIn, ChevronDown, Languages, Shield, Bell } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { PWAInstallButton } from "@/components/PWAInstallButton";

interface HeaderProps {
  hideMobileBottomNav?: boolean;
}

const Header = ({ hideMobileBottomNav = false }: HeaderProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { user, logout, openLoginModal } = useAuth();
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowAccountMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const links = [
    { to: "/", label: t("nav_home"), shortLabel: t("nav_home"), icon: <Home className="h-[17px] w-[17px] shrink-0" /> },
    { to: "/buscar", label: t("nav_search"), shortLabel: t("nav_search"), icon: <Search className="h-[17px] w-[17px] shrink-0" /> },
    { to: "/ia", label: t("nav_ai"), shortLabel: t("nav_ai"), icon: <Bot className="h-[17px] w-[17px] shrink-0" /> },
    { to: "/devocionais", label: t("nav_devotional"), shortLabel: t("nav_devotional_short"), icon: <Calendar className="h-[17px] w-[17px] shrink-0" /> },
    { to: "/favoritos", label: t("nav_favorites"), shortLabel: t("nav_favorites"), icon: <Heart className="h-[17px] w-[17px] shrink-0" /> },
    { to: "/criar", label: t("nav_create"), shortLabel: t("nav_create"), icon: <Sparkles className="h-[17px] w-[17px] shrink-0" /> },
  ];

  const mobileLinks = [
    { to: "/", icon: <Home className="h-5 w-5" />, label: t("nav_home") },
    { to: "/buscar", icon: <Search className="h-5 w-5" />, label: t("nav_search") },
    { to: "/ia", icon: <Bot className="h-5 w-5" />, label: t("nav_ai") },
    { to: "/devocionais", icon: <Calendar className="h-5 w-5" />, label: t("nav_devotional_short") },
    { to: "/favoritos", icon: <Heart className="h-5 w-5" />, label: t("nav_favorites") },
    { to: "/criar", icon: <Sparkles className="h-5 w-5" />, label: t("nav_create") },
  ];

  const isActiveRoute = (path: string) => {
    if (path === "/") {
      return (
        location.pathname === "/" ||
        location.pathname.startsWith("/livro") ||
        location.pathname.startsWith("/ler")
      );
    }
    return location.pathname.startsWith(path);
  };

  const storedName = localStorage.getItem("user_profile_name") || user?.name || "";
  const isReaderPage = location.pathname.startsWith("/livro") || location.pathname.startsWith("/ler");

  return (
    <>
      {/* Desktop e Tablet Header - Full-width Glass Bar */}
      <header className={`sticky top-0 z-50 hidden md:flex min-h-[calc(46px+env(safe-area-inset-top,0px))] md:min-h-[calc(50px+env(safe-area-inset-top,0px))] w-full items-center liquid-glass-reader-header !rounded-none backdrop-blur-2xl safe-area-top shrink-0 ios-fixed-bar ${
        isReaderPage ? "!shadow-none border-b border-white/[0.08]" : "border-b border-white/10"
      }`}>
        <div className="w-full h-[46px] md:h-[50px] flex items-center justify-between px-3 md:px-5">
          <Link to="/" className="flex items-center gap-2 md:gap-2.5 shrink-0 select-none">
            <img
              src="/icons/logo2.png"
              alt="Logo Biblia Online"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              className="h-[22px] w-[22px] md:h-[25px] md:w-[25px] object-contain pointer-events-none select-none no-copy-logo shrink-0"
            />
            <span className="font-serif text-[15px] md:text-[16.5px] font-bold text-foreground whitespace-nowrap">
              Biblia Online
            </span>
          </Link>

          <nav className="ml-auto flex items-center gap-1 md:gap-1.5 shrink-0 relative" ref={menuRef}>
            {links.map((l) => {
              const active = isActiveRoute(l.to) && !showAccountMenu && !location.pathname.startsWith("/conta");
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  className={`relative flex items-center gap-1.5 rounded-full px-2.5 md:px-3.5 py-1 text-[12.5px] md:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? "text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="activeDesktopHeaderNavPill"
                      className="absolute inset-0 rounded-full bg-primary shadow-sm"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1 md:gap-1.5">
                    {l.icon}
                    <span className="hidden xl:inline">{l.label}</span>
                    <span className="inline xl:hidden">{l.shortLabel}</span>
                  </span>
                </Link>
              );
            })}

            <PWAInstallButton variant="header" />

            {/* Ajustes Item Desktop */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowAccountMenu(!showAccountMenu)}
                className={`relative flex items-center gap-1.5 rounded-full px-2.5 md:px-3.5 py-1 text-[12.5px] md:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  location.pathname.startsWith("/conta") || showAccountMenu
                    ? "text-primary-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                }`}
              >
                {(location.pathname.startsWith("/conta") || showAccountMenu) && (
                  <motion.div
                    layoutId="activeDesktopHeaderNavPill"
                    className="absolute inset-0 rounded-full bg-primary shadow-sm"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <Settings className="h-[17px] w-[17px] shrink-0" />
                  <span>Ajustes</span>
                </span>
              </button>

              <AnimatePresence>
                {showAccountMenu && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 8 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-[200px] rounded-2xl border border-white/10 p-2.5 shadow-2xl backdrop-blur-2xl z-50 text-left space-y-2"
                    style={{
                      background: "linear-gradient(135deg, rgba(11, 25, 44, 0.95) 0%, rgba(15, 34, 60, 0.9) 50%, rgba(11, 25, 44, 0.95) 100%)",
                    }}
                  >
                    {user ? (
                      <>
                        <div className="flex items-center gap-2.5 p-2 rounded-xl">
                          <div className="h-8 w-8 rounded-full bg-accent/20 border border-accent/40 flex items-center justify-center shrink-0 overflow-hidden">
                            {user.picture ? (
                              <img src={user.picture} alt="Avatar" className="h-full w-full object-cover" />
                            ) : (
                              <User className="h-4 w-4 text-accent" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-foreground truncate">{storedName || "Usuário"}</p>
                            <p className="text-[10px] text-muted-foreground truncate">{user.email}</p>
                          </div>
                        </div>

                        <div className="pt-1 space-y-1">
                          <button
                            type="button"
                            onClick={() => {
                              setShowAccountMenu(false);
                              navigate("/conta");
                            }}
                            className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-foreground hover:bg-accent/15 hover:text-accent transition-all cursor-pointer"
                          >
                            <Settings className="h-4 w-4 text-sky-400 shrink-0" />
                            <span>Configurações</span>
                          </button>
                          <PWAInstallButton variant="menu" onAction={() => setShowAccountMenu(false)} />
                        </div>

                        <div className="pt-1 border-t border-white/10">
                          <button
                            type="button"
                            onClick={async () => {
                              setShowAccountMenu(false);
                              await logout();
                              navigate("/", { replace: true });
                            }}
                            className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-destructive hover:bg-destructive/10 transition-all cursor-pointer"
                          >
                            <LogOut className="h-4 w-4 text-destructive shrink-0" />
                            <span>Sair</span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAccountMenu(false);
                            openLoginModal();
                          }}
                          className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-foreground hover:bg-accent/15 hover:text-accent transition-all cursor-pointer"
                        >
                          <LogIn className="h-4 w-4 text-sky-400 shrink-0" />
                          <span>Fazer login</span>
                        </button>
                        <PWAInstallButton variant="menu" onAction={() => setShowAccountMenu(false)} />
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>
        </div>
      </header>

      {/* Mobile Top Header - Compact Glass Bar (oculto em /conta pois Ajustes tem barra própria com botão Voltar) */}
      {!location.pathname.startsWith("/conta") && (
        <header className={`sticky top-0 z-50 md:hidden flex min-h-[calc(44px+env(safe-area-inset-top,0px))] w-full items-center liquid-glass-reader-header !rounded-none backdrop-blur-2xl safe-area-top shrink-0 ios-fixed-bar ${
          isReaderPage ? "!shadow-none border-b border-white/[0.08]" : "border-b border-white/10"
        }`}>
        <div className="relative flex h-11 items-center justify-center px-4 w-full">
          <Link to="/" className="flex items-center gap-2 select-none">
            <img
              src="/icons/logo2.png"
              alt="Logo Biblia Online"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              className="h-6 w-6 object-contain pointer-events-none select-none no-copy-logo"
            />
            <span className="font-serif text-base font-bold text-foreground">
              Biblia Online
            </span>
          </Link>
          <div className="absolute right-3 flex items-center">
            <PWAInstallButton variant="header" />
          </div>
        </div>
        </header>
      )}

      {/* Mobile Bottom Navigation - Glass Bar */}
      {!hideMobileBottomNav && (
      <nav className={`fixed -bottom-px left-0 right-0 z-50 md:hidden liquid-glass-reader-header !border-b-0 !rounded-none backdrop-blur-2xl safe-area-bottom ios-fixed-bar ${
        isReaderPage ? "border-t border-white/[0.08]" : "border-t border-white/10"
      }`}>
        <div className="flex items-center justify-around px-1 py-1">
          {mobileLinks.map((l) => {
            const active = isActiveRoute(l.to) && !showAccountMenu && !location.pathname.startsWith("/conta");
            return (
              <Link
                key={l.to}
                to={l.to}
                className={`relative flex flex-col items-center justify-center p-2 rounded-full transition-colors ${
                  active ? "text-primary-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="activeMobileHeaderNavPill"
                    className="absolute inset-0 rounded-full bg-primary shadow-sm"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <span className="relative z-10">
                  {l.icon}
                </span>
              </Link>
            );
          })}

          {/* Ajustes Icon Mobile */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowAccountMenu(!showAccountMenu)}
              className={`relative flex flex-col items-center justify-center p-2 rounded-full transition-colors cursor-pointer ${
                location.pathname.startsWith("/conta") || showAccountMenu
                  ? "text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {(location.pathname.startsWith("/conta") || showAccountMenu) && (
                <motion.div
                  layoutId="activeMobileHeaderNavPill"
                  className="absolute inset-0 rounded-full bg-primary shadow-sm"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative z-10">
                <Settings className="h-5 w-5" />
              </span>
            </button>

            <AnimatePresence>
              {showAccountMenu && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -10 }}
                  transition={{ duration: 0.15 }}
                  className="fixed bottom-16 right-3 w-[200px] rounded-2xl border border-white/10 p-2.5 shadow-2xl backdrop-blur-2xl z-50 text-left space-y-2"
                  style={{
                    background: "linear-gradient(135deg, rgba(11, 25, 44, 0.95) 0%, rgba(15, 34, 60, 0.9) 50%, rgba(11, 25, 44, 0.95) 100%)",
                  }}
                >
                  {user ? (
                    <>
                      <div className="flex items-center gap-2.5 p-2 rounded-xl">
                        <div className="h-8 w-8 rounded-full bg-accent/20 border border-accent/40 flex items-center justify-center shrink-0 overflow-hidden">
                          {user.picture ? (
                            <img src={user.picture} alt="Avatar" className="h-full w-full object-cover" />
                          ) : (
                            <User className="h-4 w-4 text-accent" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-foreground truncate">{storedName || "Usuário"}</p>
                          <p className="text-[10px] text-muted-foreground truncate">{user.email}</p>
                        </div>
                      </div>

                      <div className="pt-1 space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAccountMenu(false);
                            navigate("/conta");
                          }}
                          className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-foreground hover:bg-accent/15 hover:text-accent transition-all cursor-pointer"
                        >
                          <Settings className="h-4 w-4 text-sky-400 shrink-0" />
                          <span>Configurações</span>
                        </button>
                        <PWAInstallButton variant="menu" onAction={() => setShowAccountMenu(false)} />
                      </div>

                      <div className="pt-1 border-t border-white/10">
                        <button
                          type="button"
                          onClick={async () => {
                            setShowAccountMenu(false);
                            await logout();
                            navigate("/", { replace: true });
                          }}
                          className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-destructive hover:bg-destructive/10 transition-all cursor-pointer"
                        >
                          <LogOut className="h-4 w-4 text-destructive shrink-0" />
                          <span>Sair</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setShowAccountMenu(false);
                          openLoginModal();
                        }}
                        className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-foreground hover:bg-accent/15 hover:text-accent transition-all cursor-pointer"
                      >
                        <LogIn className="h-4 w-4 text-sky-400 shrink-0" />
                        <span>Fazer login</span>
                      </button>
                      <PWAInstallButton variant="menu" onAction={() => setShowAccountMenu(false)} />
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </nav>
      )}
    </>
  );
};

export default Header;