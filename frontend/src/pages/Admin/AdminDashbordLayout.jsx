import * as React from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { TooltipProvider } from '@/components/ui/tooltip';

import {
  LayoutDashboard,
  Users,
  UserPlus,
  Sparkles,
  LogOut,
  ChevronDown,
  Sun,
  Moon,
  Search,
  LayoutGrid,
  Leaf,
  Package,
  Factory,
  Store,
  ClipboardList,
  Settings,
  ShieldAlert,
} from 'lucide-react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarRail,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { useIsMobile } from '@/hooks/use-mobile';
import { useChristmas } from '@/context/ChristmasContext';
import {
  FairyLightsStrip,
  SantaHatBadge,
  SidebarChristmasAccent,
  SnowToggleButton,
} from '@/components/christmas/ChristmasEffects';
import DefaultThemeSelector, {
  clearAuthPreservingPrefs,
  resolveInitialDarkMode,
} from '@/components/DefaultThemeSelector';

const ADMIN_NAV = [
  {
    title: 'Sections Overview',
    url: '/admin/overview',
    matchPaths: ['/admin/overview'],
    icon: LayoutDashboard,
  },
  {
    title: 'Manage Users',
    url: '/admin/settings',
    matchPaths: ['/admin', '/admin/settings', '/admin/manage-users'],
    icon: Users,
  },
  {
    title: 'Create New User',
    url: '/admin/create-user',
    matchPaths: ['/admin/create-user'],
    icon: UserPlus,
  },
  {
    title: 'AI Analyze',
    url: '/admin/ai-analyze',
    matchPaths: ['/admin/ai-analyze'],
    icon: Sparkles,
  },
];

export default function AdminDashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { isSeasonalActive } = useChristmas();

  const [searchQuery, setSearchQuery] = React.useState('');
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);

  React.useEffect(() => {
    if (isMobile) {
      setIsSidebarOpen(false);
    }
  }, [isMobile]);

  const [isDark, setIsDark] = React.useState(false);

  React.useEffect(() => {
    const initialDark = resolveInitialDarkMode();
    document.documentElement.classList.toggle('dark', initialDark);
    setIsDark(initialDark);
  }, []);

  const toggleTheme = () => {
    const root = window.document.documentElement;
    if (isDark) {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    } else {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    }
    setIsDark(!isDark);
  };

  const currentUsername = localStorage.getItem('username') || 'Unknown User';
  const currentUserRole = localStorage.getItem('userRole') || localStorage.getItem('role') || 'User';

  // Restrict Admin Section to Admin and Developer roles
  React.useEffect(() => {
    if (currentUserRole !== 'Admin' && currentUserRole !== 'Developer') {
      toast.error('Access Denied. Admins and Developers only.');
      navigate('/', { replace: true });
    }
  }, [currentUserRole, navigate]);

  let allowedPaths = [];
  try {
    allowedPaths = JSON.parse(localStorage.getItem('allowedPaths')) || [];
  } catch {
    allowedPaths = [];
  }

  const systemModules = [
    { id: 'handmade', name: 'H/T Factory Section', icon: Leaf, path: '/dashboard' },
    { id: 'packing', name: 'Packing Section', icon: Package, path: '/packing' },
    { id: 'factory', name: 'Factory Section', icon: Factory, path: '/factory' },
    { id: 'localSale', name: 'Local Sale Section', icon: Store, path: '/localsale' },
    { id: 'manufacturer', name: 'Manufacturing Section', icon: ClipboardList, path: '/manufacturer' },
    { id: 'admin', name: 'Admin Section', icon: Settings, path: '/admin/settings' },
  ];

  const accessibleModules = systemModules.filter((mod) => allowedPaths.includes(mod.id));
  const currentModule =
    accessibleModules.find((mod) => location.pathname.startsWith('/admin') && mod.id === 'admin') ||
    accessibleModules[0];

  const handleLogout = () => {
    clearAuthPreservingPrefs();
    navigate('/', { replace: true });
  };

  React.useEffect(() => {
    const checkTokenExpiry = () => {
      const token = localStorage.getItem('token');
      if (!token) {
        handleAutoLogout();
        return;
      }

      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const expiryTime = payload.exp * 1000;
        const currentTime = Date.now();

        if (currentTime >= expiryTime) {
          handleAutoLogout();
        } else {
          const timeoutId = setTimeout(handleAutoLogout, expiryTime - currentTime);
          return () => clearTimeout(timeoutId);
        }
      } catch {
        handleAutoLogout();
      }
    };

    const handleAutoLogout = () => {
      localStorage.clear();
      toast.error('Session Expired. Please login again.');
      navigate('/', { replace: true });
    };

    checkTokenExpiry();
  }, [navigate]);

  const getBreadcrumbTitle = () => {
    if (location.pathname === '/admin/overview') return 'Sections Overview';
    if (location.pathname === '/admin/create-user') return 'Create New User';
    if (location.pathname === '/admin/ai-analyze') return 'AI Report Analyzer';
    return 'Manage Users';
  };

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const filteredNav = ADMIN_NAV.filter((item) =>
    item.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <TooltipProvider delayDuration={0}>
      <SidebarProvider open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
        <Sidebar
          collapsible="icon"
          className="border-none !bg-[#F4F7F5] dark:!bg-zinc-950 !opacity-100 z-[60] transition-[width] duration-300 ease-in-out"
        >
          <FairyLightsStrip count={8} className="pt-0.5" />
          <SidebarHeader className={isSeasonalActive ? 'pt-2 pb-2 px-4' : 'pt-6 pb-2 px-4'}>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  size="lg"
                  className={`relative hover:bg-white/50 dark:hover:bg-zinc-900 cursor-default rounded-2xl transition-all duration-300 !overflow-visible ${
                    isSeasonalActive ? 'bg-white/85 dark:bg-zinc-900/85 border border-[#EAB308]/60 xmas-gold-sparkle' : ''
                  }`}
                >
                  <SidebarChristmasAccent />
                  <div className="relative shrink-0">
                    <SantaHatBadge className="-top-2.5 left-1.5 w-5 h-5" />
                    <img src="/logo.png" alt="Logo" className="w-9 h-9 object-contain" />
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight ml-2">
                    <span className="truncate font-bold tracking-tight text-[#1B6A31] dark:text-green-500 text-[16px]">
                      Athukorala Group
                    </span>
                    <span className="truncate text-xs font-medium text-[#4A9E46] dark:text-green-600">
                      Admin Section
                    </span>
                  </div>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>

          <SidebarContent className="px-2 mt-2 relative">
            {/* Sidebar Search */}
            <div className="px-2 mb-2 relative z-50">
              <div
                className={`relative flex items-center transition-opacity duration-300 ${
                  !isSidebarOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
              >
                <Search className="absolute left-3 text-gray-400 dark:text-gray-500" size={16} />
                <input
                  type="text"
                  placeholder="Search pages..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 focus:border-[#1B6A31] dark:focus:border-green-600 rounded-xl py-2 pl-9 pr-4 text-sm outline-none transition-all dark:text-white shadow-sm"
                />
              </div>
            </div>

            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-bold text-gray-400 dark:text-gray-500 tracking-widest uppercase mb-2 ml-2">
                Administration
              </SidebarGroupLabel>
              <SidebarMenu>
                {filteredNav.map((item) => {
                  const isActive = item.matchPaths.includes(location.pathname);
                  const isAI = item.url === '/admin/ai-analyze';
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.title}
                        onClick={() => navigate(item.url)}
                        className={`cursor-pointer transition-all duration-300 py-6 rounded-full mb-1 ${
                          isActive
                            ? 'bg-white dark:bg-zinc-900 shadow-sm text-[#1B6A31] dark:text-green-500 font-bold ring-1 ring-gray-200/50 dark:ring-zinc-800'
                            : 'text-gray-500 dark:text-gray-400 hover:text-[#1B6A31] dark:hover:text-green-500 hover:bg-white/60 dark:hover:bg-zinc-900/50'
                        }`}
                      >
                        <div className="flex items-center gap-3 px-2">
                          <item.icon
                            className={
                              isActive
                                ? isAI
                                  ? 'text-[#EAB308]'
                                  : 'text-[#4A9E46] dark:text-green-500'
                                : isAI
                                ? 'text-[#CA8A04]'
                                : ''
                            }
                            size={20}
                          />
                          <span className="text-[15px]">{item.title}</span>
                        </div>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroup>

            {isSidebarOpen && (
              <div className="mx-2 mt-6 p-4 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/50 rounded-2xl text-orange-800 dark:text-orange-300 text-xs font-semibold leading-relaxed">
                <ShieldAlert size={16} className="mb-2" />
                Admin settings modify core system access. Assign user permissions carefully.
              </div>
            )}
          </SidebarContent>

          <SidebarRail />
        </Sidebar>

        <SidebarInset className="bg-[#F4F7F5] dark:bg-zinc-950 relative flex flex-col h-screen overflow-hidden p-2 md:p-4">
          <header className="flex h-14 bg-white/70 dark:bg-zinc-900/70 backdrop-blur-2xl border border-white dark:border-zinc-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl shrink-0 items-center justify-between gap-2 absolute top-4 left-4 right-4 z-40 px-4 transition-all">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="text-gray-400 hover:text-[#1B6A31] dark:hover:text-green-500 transition-colors" />
              <Separator orientation="vertical" className="mr-2 h-5 bg-gray-200 dark:bg-zinc-700" />

              <Breadcrumb className="hidden sm:block">
                <BreadcrumbList>
                  <BreadcrumbItem className="hidden md:block">
                    <BreadcrumbLink
                      className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 font-medium cursor-pointer transition-colors"
                      onClick={() => navigate('/admin/settings')}
                    >
                      Admin Section
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="hidden md:block text-gray-300 dark:text-gray-600" />
                  <BreadcrumbItem>
                    <BreadcrumbPage className="font-bold text-[#1B6A31] dark:text-green-500 tracking-tight">
                      {getBreadcrumbTitle()}
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </div>

            <div className="flex items-center gap-2 sm:gap-4 md:mr-2">
              <p className="hidden md:block text-sm font-medium p-4 dark:text-white">{today}</p>

              {accessibleModules.length > 1 && (
                <>
                  <DropdownMenu>
                    <DropdownMenuTrigger className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-zinc-800/50 hover:bg-gray-100 dark:hover:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl transition-all focus:outline-none group">
                      <LayoutGrid
                        size={18}
                        className="text-gray-600 dark:text-gray-300 group-hover:text-[#1B6A31] dark:group-hover:text-green-500 transition-colors"
                      />
                      <span className="hidden lg:block text-sm font-bold text-gray-700 dark:text-gray-200">
                        {currentModule?.name || 'Switch Section'}
                      </span>
                      <ChevronDown size={14} className="text-gray-400" />
                    </DropdownMenuTrigger>

                    <DropdownMenuContent
                      className="w-56 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-gray-100 dark:border-zinc-800 shadow-xl p-2 mt-2 z-[70]"
                      align="end"
                    >
                      <DropdownMenuLabel className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1 px-2">
                        System Sections
                      </DropdownMenuLabel>

                      {accessibleModules.map((mod) => (
                        <DropdownMenuItem
                          key={mod.id}
                          onClick={() => {
                            if (currentModule?.id !== mod.id) navigate(mod.path);
                          }}
                          className={`cursor-pointer rounded-xl py-3 mb-1 font-medium flex items-center transition-colors ${
                            currentModule?.id === mod.id
                              ? 'bg-[#8CC63F]/15 text-[#1B6A31] dark:bg-green-500/10 dark:text-green-400 pointer-events-none'
                              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800'
                          }`}
                        >
                          <mod.icon className="mr-3 h-4 w-4" /> {mod.name}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <Separator orientation="vertical" className="h-6 bg-gray-200 dark:bg-zinc-700 hidden sm:block" />
                </>
              )}

              <SnowToggleButton compact />

              <button
                onClick={toggleTheme}
                title="Toggle Dark Mode"
                className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 transition-colors text-gray-600 dark:text-gray-400 focus:outline-none"
              >
                {isDark ? <Sun size={18} className="text-yellow-500" /> : <Moon size={18} />}
              </button>

              <Separator orientation="vertical" className="h-6 bg-gray-200 dark:bg-zinc-700 hidden sm:block" />

              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 focus:outline-none group">
                  <Avatar className="h-9 w-9 rounded-xl border border-gray-200 dark:border-zinc-800 shadow-sm transition-transform group-hover:scale-105">
                    <AvatarFallback className="rounded-xl bg-[#8CC63F]/20 text-[#1B6A31] dark:text-green-400 font-bold text-sm">
                      {currentUsername.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden md:grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-bold text-gray-800 dark:text-gray-200 mb-0.5">
                      {currentUsername}
                    </span>
                    <span className="truncate text-[10px] font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase leading-none">
                      {currentUserRole}
                    </span>
                  </div>
                  <ChevronDown className="size-4 text-gray-400 hidden md:block transition-transform group-data-[state=open]:rotate-180" />
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  className="w-56 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-gray-100 dark:border-zinc-800 shadow-xl p-2 mt-2 z-[70]"
                  align="end"
                >
                  <DropdownMenuLabel className="p-0 font-normal">
                    <div className="flex items-center gap-3 px-2 py-3 text-left text-sm">
                      <Avatar className="h-10 w-10 rounded-xl">
                        <AvatarFallback className="rounded-xl bg-[#8CC63F]/20 text-[#1B6A31] dark:text-green-400 font-bold">
                          {currentUsername.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="grid flex-1 text-left text-sm leading-tight">
                        <span className="truncate font-bold text-gray-900 dark:text-gray-100">
                          {currentUsername}
                        </span>
                        <span className="truncate text-[10px] font-bold tracking-wider uppercase text-gray-500 dark:text-gray-400 mt-0.5">
                          {currentUserRole}
                        </span>
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-gray-100 dark:bg-zinc-800 my-1" />

                  <DefaultThemeSelector onThemeApplied={setIsDark} />

                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-700 dark:hover:text-red-300 rounded-xl py-3 font-medium flex items-center mt-1 focus:bg-red-50 dark:focus:bg-red-900/20 focus:text-red-700 dark:focus:text-red-300"
                  >
                    <LogOut className="mr-3 h-4 w-4" /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <div className="flex-1 mt-16 bg-white dark:bg-zinc-900 rounded-[2rem] shadow-[0_0_40px_rgb(0,0,0,0.02)] border border-gray-100 dark:border-zinc-800 overflow-hidden relative flex flex-col transition-colors duration-300">
            <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-zinc-700 hover:scrollbar-thumb-gray-300 dark:hover:scrollbar-thumb-zinc-600 p-4 sm:p-6 md:p-8">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="h-full"
              >
                <Outlet />
              </motion.div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
