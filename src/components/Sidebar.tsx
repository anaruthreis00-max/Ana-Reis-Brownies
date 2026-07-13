import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  ArrowRightLeft, 
  TrendingUp, 
  TrendingDown, 
  Cookie, 
  Layers, 
  ShoppingBag, 
  Users, 
  Truck, 
  FolderTree, 
  FileText, 
  Settings, 
  Database, 
  LogOut, 
  Sun, 
  Moon,
  Menu,
  X,
  Sparkles,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export type ScreenType = 
  | 'dashboard' 
  | 'cashFlow' 
  | 'revenues' 
  | 'expenses' 
  | 'products' 
  | 'inventory' 
  | 'sales' 
  | 'customers' 
  | 'suppliers' 
  | 'categories' 
  | 'reports' 
  | 'config' 
  | 'backup';

interface SidebarProps {
  activeScreen: ScreenType;
  setActiveScreen: (screen: ScreenType) => void;
  onLogout: () => void;
  companyName: string;
  userName?: string | null;
  userPhoto?: string | null;
  isGoogleUser?: boolean;
  isSyncing?: boolean;
}

export function Sidebar({
  activeScreen,
  setActiveScreen,
  onLogout,
  companyName,
  userName = 'Ana Reis',
  userPhoto,
  isGoogleUser = false,
  isSyncing = false
}: SidebarProps) {
  
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => localStorage.getItem('sidebar-collapsed') === 'true');

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'cashFlow', label: 'Fluxo de Caixa', icon: <ArrowRightLeft className="w-4 h-4" /> },
    { id: 'revenues', label: 'Receitas', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'expenses', label: 'Despesas', icon: <TrendingDown className="w-4 h-4" /> },
    { id: 'products', label: 'Produtos', icon: <Cookie className="w-4 h-4" /> },
    { id: 'inventory', label: 'Estoque', icon: <Layers className="w-4 h-4" /> },
    { id: 'sales', label: 'Vendas', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'customers', label: 'Clientes', icon: <Users className="w-4 h-4" /> },
    { id: 'suppliers', label: 'Fornecedores', icon: <Truck className="w-4 h-4" /> },
    { id: 'categories', label: 'Categorias', icon: <FolderTree className="w-4 h-4" /> },
    { id: 'reports', label: 'Relatórios', icon: <FileText className="w-4 h-4" /> },
    { id: 'config', label: 'Configurações', icon: <Settings className="w-4 h-4" /> },
    { id: 'backup', label: 'Backup do Sistema', icon: <Database className="w-4 h-4" /> },
  ] as const;

  const handleToggleCollapse = () => {
    const nextState = !isCollapsed;
    setIsCollapsed(nextState);
    localStorage.setItem('sidebar-collapsed', String(nextState));
  };

  const handleItemClick = (screenId: ScreenType) => {
    setActiveScreen(screenId);
    setMobileOpen(false); // Close mobile drawer when clicked
  };

  return (
    <>
      {/* Mobile Header / Hamburger Row */}
      <div className="md:hidden flex items-center justify-between p-3 bg-white dark:bg-brand-dark-card border-b border-brand-beige dark:border-neutral-800 text-neutral-800 dark:text-brand-beige sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-brand-brown flex items-center justify-center text-white font-bold font-display text-xs">
            AR
          </div>
          <span className="font-display font-bold text-xs tracking-tight text-neutral-900 dark:text-brand-beige">
            {companyName}
          </span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-850 rounded-xl"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar Drawer Container */}
      <div
        className={`fixed md:sticky top-0 left-0 bottom-0 h-screen bg-white dark:bg-brand-dark-card border-r border-brand-beige/60 dark:border-neutral-800/80 flex flex-col justify-between transition-all duration-300 z-40 md:translate-x-0 ${
          isCollapsed ? 'md:w-20' : 'md:w-64'
        } ${
          mobileOpen ? 'translate-x-0 shadow-2xl w-64' : '-translate-x-full md:shadow-none'
        }`}
      >
        <div className="flex flex-col flex-1 overflow-y-auto no-scrollbar">
          {/* Brand Header */}
          <div className={`p-4 border-b border-brand-beige/40 dark:border-neutral-800/40 flex items-center ${isCollapsed ? 'flex-col gap-2 justify-center' : 'justify-between'}`}>
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-full bg-brand-brown flex items-center justify-center text-white font-bold font-display text-sm shadow-md shadow-brand-brown/15 relative shrink-0">
                AR
              </div>
              {!isCollapsed && (
                <div className="text-left animate-fade-in">
                  <h2 className="font-display font-bold text-neutral-800 dark:text-brand-beige text-xs tracking-tight leading-tight">
                    {companyName}
                  </h2>
                  <span className="text-[9px] text-neutral-400 dark:text-neutral-500 font-light flex items-center gap-0.5">
                    <Sparkles className="w-2.5 h-2.5 text-brand-brown shrink-0" /> Atelier de Brownies
                  </span>
                </div>
              )}
            </div>
            
            <button
              onClick={handleToggleCollapse}
              className={`hidden md:flex p-1 bg-brand-beige text-brand-brown hover:bg-brand-brown hover:text-white dark:bg-[#1E1712] dark:text-brand-beige dark:hover:bg-brand-brown dark:hover:text-white rounded border border-brand-brown/20 transition-all duration-200 hover:shadow-sm ${isCollapsed ? 'mt-1' : ''}`}
              title={isCollapsed ? "Expandir Menu" : "Recolher Menu"}
            >
              {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
            </button>

            {mobileOpen && (
              <button
                onClick={() => setMobileOpen(false)}
                className="p-1.5 hover:bg-neutral-100 rounded text-neutral-400 md:hidden"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Navigation Links */}
          <nav className="p-2 space-y-0.5">
            {menuItems.map((item) => {
              const active = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id)}
                  className={`w-full flex items-center rounded-xl text-xs font-semibold tracking-wide transition-all group ${
                    isCollapsed ? 'justify-center p-2' : 'gap-2.5 px-3 py-2'
                  } ${
                    active
                      ? 'bg-brand-brown text-white shadow shadow-brand-brown/10 border border-brand-brown'
                      : 'text-neutral-600 hover:bg-white hover:text-brand-brown hover:border-brand-brown border border-transparent hover:shadow-sm'
                  }`}
                  title={isCollapsed ? item.label : undefined}
                >
                  <span className={`shrink-0 transition-colors ${active ? 'text-white' : 'text-neutral-400 group-hover:text-brand-brown'}`}>
                    {item.icon}
                  </span>
                  {!isCollapsed && <span className="animate-fade-in">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile / Utility Rail */}
        <div className="p-2 border-t border-brand-beige/40 space-y-2 flex flex-col items-center">
          {/* Real-time Cloud Synchronization status badge */}
          {isGoogleUser && (
            <div className={`w-full flex items-center ${isCollapsed ? 'justify-center' : 'justify-between px-2'} py-1 bg-brand-beige/50 border border-brand-brown/10 rounded-xl`}>
              {!isCollapsed && (
                <span className="text-[9px] font-bold text-brand-brown/80 uppercase tracking-widest leading-none">
                  {isSyncing ? 'Sincronizando' : 'Nuvem Ativa'}
                </span>
              )}
              <span className={`w-2 h-2 rounded-full ${isSyncing ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'} shrink-0`} />
            </div>
          )}

          {/* User badge */}
          <div className={`w-full flex ${isCollapsed ? 'flex-col gap-1.5' : 'justify-between'} items-center`}>
            <div className="flex items-center gap-1.5 max-w-[80%] overflow-hidden">
              {userPhoto ? (
                <img 
                  src={userPhoto} 
                  alt={userName || 'Perfil'} 
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded border border-brand-brown/10 shrink-0 object-cover"
                />
              ) : (
                <div className="w-7 h-7 rounded bg-brand-beige text-brand-brown font-bold text-[10px] flex items-center justify-center border border-brand-brown/10 uppercase shrink-0">
                  {userName ? userName.slice(0, 2) : 'AR'}
                </div>
              )}
              {!isCollapsed && (
                <div className="text-left animate-fade-in overflow-hidden max-w-[100%]">
                  <div className="text-xs font-bold text-neutral-800 leading-none truncate">{userName || 'Ana Reis'}</div>
                  <div className="text-[8px] text-neutral-400 uppercase font-bold tracking-widest mt-0.5 truncate">
                    {isGoogleUser ? 'Google User' : 'Admin'}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={onLogout}
              className="p-1.5 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded border border-transparent hover:border-rose-200 shrink-0"
              title="Sair do Sistema"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-35 md:hidden"
        ></div>
      )}
    </>
  );
}
export default Sidebar;
