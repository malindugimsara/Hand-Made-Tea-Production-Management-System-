import * as React from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import { TooltipProvider } from '@/components/ui/tooltip';

// --- LUCIDE ICONS ---
import {
  LayoutDashboard,
  LogOut,
  ChevronRight,
  ChevronDown,
  Sun,
  Moon,
  Store,
  Search,
  Leaf,
  LayoutGrid,
  Factory,
  Truck,
  Users,
  FileText,
  Package,
  ClipboardList,
  Settings,
} from 'lucide-react';

// --- SHADCN COMPONENTS ---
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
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
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
} from '@/components/ui/sidebar';
import { useIsMobile } from '@/hooks/use-mobile';
import toast from 'react-hot-toast';
import { useChristmas } from '@/context/ChristmasContext';
import {
  FairyLightsStrip,
  SantaHatBadge,
  SidebarChristmasAccent,
  SnowToggleButton,
} from '@/components/christmas/ChristmasEffects';

// --- NEW ROLE-BASED DATA CONFIGURATION FOR MANUFACTURER ---
const DATA = {
  manufacturer: {
    name: 'Athukorala Group',
    plan: 'Manufacturer Section',
    logo: () => <img src="/logo.png" alt="Logo" className="w-9 h-9 object-contain" />,
  },
  quickLinks: [
    { name: 'Dashboard Home', url: '/manufacturer', icon: LayoutDashboard },
  ],
  navMain: [
    {
      title: 'B/L Operations',
      icon: Store,
      items: [
        // 💡 1. Wither Leaf Sub-menu (Level 2)
        { 
          title: 'Wither Leaf', 
          items: [
            { title: 'Enter Wither Leaf', url: '/manufacturer/bl-production/witherLeafForm', nonViewer: true },
            { title: 'Wither Leaf Summary', url: '/manufacturer/bl-production/witherLeafSummary' },
          ]
        },

        // 💡 2. Dhool Rolling Sub-menu (Level 2)
        {
          title: 'Dhool Rolling',
          items: [
            { title: "Enter Dhool Rolling", url: "/manufacturer/bl-production/dhoolRollingSection", nonViewer: true },
            { title: "Dhool Rolling Summary", url: "/manufacturer/bl-production/dhoolRollingSummary" },
          ]
        },
        {
          title: 'Hydro Meter',
          items: [
            { title: "Enter HydroMeter", url: "/manufacturer/bl-production/hydroMetersentry", nonViewer: true },
            { title: "View HydroMeter", url: "/manufacturer/bl-production/hydroMeterview" },
          ]
        },
        {
          title: 'Drier Section',
          items: [
            { title: "Enter Drier Section", url: "/manufacturer/bl-production/firingSection", nonViewer: true },
            { title: "View Drier Section", url: "/manufacturer/bl-production/firingSectionSummary" },
          ]
        },
      ],
    },
    {
      title: 'Loft Leaf',
      icon: Leaf,
      items: [
        // 💡 1. Wither Leaf Sub-menu (Level 2)
        { 
          title: 'Leaf Count', 
          items: [
            { title: 'Enter L/L Count', url: '/manufacturer/factory-loft-leaf', nonViewer: true },
            { title: 'View L/L Count', url: '/manufacturer/view-factory-loft-leaf'},
          ],
        },

        // 💡 2. Dhool Rolling Sub-menu (Level 2)
        { 
          title: 'Weekly Summary', 
          items: [
            { title: 'Weekly L/L Summary', url: '/manufacturer/weekly-loft-leaf-summary'},
            { title: 'Collector L/L Summary', url: '/manufacturer/collector-quality-difference'},
            { title: 'Best L/L Chart', url: '/manufacturer/best-collector-count-chart'},
          ],
        },

        { 
          title: 'Monthly Summary', 
          items: [
            { title: 'Simple Average', url: '/manufacturer/simple-avg-factory-loft-leaf', adminOnly: true, nonViewer: true },
            { title: 'Weight Average', url: '/manufacturer/weight-avg-factory-loft-leaf', adminOnly: true, nonViewer: true },
            { title: 'G/L Ranking Report', url: '/manufacturer/green-leaf-monthly-ranking', adminOnly: true, nonViewer: true },
            { title: 'G/L Quality Report', url: '/manufacturer/green-leaf-monthly-report', adminOnly: true, nonViewer: true },
            { title: 'TC5 Report', url: '/manufacturer/tc5report'},
            { title: 'TC5 Manual Report', url: '/manufacturer/tc5manualreport'},
            { title : 'Commission Report', url: '/manufacturer/commission-report'}, 
          ],
        },
      ],
    }
  ],
};

export default function ManufacturerDashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { christmasMode } = useChristmas();

  // --- SEARCH BAR STATE ---
  const [searchQuery, setSearchQuery] = React.useState('');

  // --- SIDEBAR HOVER & DELAY LOGIC ---
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);

  React.useEffect(() => {
    if (isMobile) {
      setIsSidebarOpen(false);
    }
  }, [isMobile]);

  // --- THEME STATE LOGIC ---
  const [isDark, setIsDark] = React.useState(false);

  React.useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      document.documentElement.classList.add('dark');
      setIsDark(true);
    }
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

  // --- AUTHENTICATION LOGIC ---
  const currentUsername = localStorage.getItem('username') || 'Unknown User';
  const currentUserRole = localStorage.getItem('userRole') || localStorage.getItem('role') || 'User';

  // NEW: Retrieve Allowed Paths from localStorage
  let allowedPaths = [];
  try {
    allowedPaths = JSON.parse(localStorage.getItem('allowedPaths')) || [];
  } catch (e) {
    allowedPaths = [];
  }

  // 💡 NEW: SYSTEM MODULES DEFINITION
  const systemModules = [
    { id: 'handmade', name: 'H/T Factory Section', icon: Leaf, path: '/dashboard' },
    { id: 'packing', name: 'Packing Section', icon: Package, path: '/packing' },
    { id: 'factory', name: 'Factory Section', icon: Factory, path: '/factory' },
    { id: 'localSale', name: 'Local Sale Section', icon: Store, path: '/localsale' },
    { id: 'manufacturer', name: 'Manufacturing Section', icon: ClipboardList, path: '/manufacturer' },
    { id: 'admin', name: 'Admin Settings', icon: Settings, path: '/admin/settings' },
  ];

  // 💡 Filter the modules based on allowedPaths from localStorage
  const accessibleModules = systemModules.filter(mod => allowedPaths.includes(mod.id));
  
  // 💡 Determine the current module based on the current path
  const currentModule = accessibleModules.find(mod => location.pathname.startsWith(mod.path)) || accessibleModules[0];

  const handleLogout = () => {
    localStorage.clear();
    navigate('/', { replace: true });
  };

  // 💡 NEW: AUTO LOGOUT LOGIC (Token Expiration Check)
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
          const timeRemaining = expiryTime - currentTime;
          
          const timeoutId = setTimeout(() => {
            handleAutoLogout();
          }, timeRemaining);

          return () => clearTimeout(timeoutId); // Cleanup function
        }
      } catch (error) {
        console.error("Invalid token format", error);
        handleAutoLogout();
      }
    };

    const handleAutoLogout = () => {
      localStorage.clear();
      toast.error("Session Expired. Please login again.");
      navigate('/', { replace: true });
    };

    checkTokenExpiry();
  }, [navigate]);

  // NEW: URL-based access control (evaluate allowedPages)
  const allowedPages = React.useMemo(() => {
    try { return JSON.parse(localStorage.getItem('allowedPages')) || []; } 
    catch { return []; }
  }, []);

  // 💡 NEW: Check if the user has access to a specific URL
  const hasAccess = React.useCallback((url) => {
    if (currentUserRole === 'Admin' || currentUserRole === 'Developer') return true; // Display full navigation menu for Admin and Developer roles
    if (!url) return false;
    return allowedPages.includes(url);
  }, [currentUserRole, allowedPages]);

  // --- CUSTOM BREADCRUMB FALLBACK LOGIC ---
  const getCustomBreadcrumbTitle = (path) => {
    switch (path) {
      case '/manufacturer/bl-production': return 'B/L Production';
      case '/manufacturer/factory-loft-leaf': return 'Enter L/L Count';
      case '/manufacturer/view-factory-loft-leaf': return 'View L/L Count';
      case '/manufacturer/simple-avg-factory-loft-leaf': return 'Simple Average';
      case '/manufacturer/weight-avg-factory-loft-leaf': return 'Weight Average';
      default: return null;
    }
  };

  // --- DYNAMIC BREADCRUMB LOGIC (Updated for Level 2) ---
  const generateBreadcrumbs = () => {
    const paths = [{ title: 'System', url: '/' }];

    // 1. Quick Links
    const quickLink = DATA.quickLinks.find(item => item.url === location.pathname);
    if (quickLink) {
      paths.push({ title: quickLink.name, url: quickLink.url });
      return paths;
    }

    // 2. Main Navigation (Nested Level 1 & 2 Support)
    for (const group of DATA.navMain) {
      for (const subItem of group.items) {
        if (subItem.items) {
          // Check Level 2
          const matchedLvl2 = subItem.items.find(lvl2 => lvl2.url === location.pathname);
          if (matchedLvl2) {
            paths.push({ title: group.title, url: '' });
            paths.push({ title: subItem.title, url: '' });
            paths.push({ title: matchedLvl2.title, url: matchedLvl2.url });
            return paths;
          }
        } else if (subItem.url === location.pathname) {
          // Check Level 1
          paths.push({ title: group.title, url: '' });
          paths.push({ title: subItem.title, url: subItem.url });
          return paths;
        }
      }
    }

    // 3. Fallback
    const customTitle = getCustomBreadcrumbTitle(location.pathname);
    if (customTitle) {
      if (location.pathname.includes('/manufacturer/')) {
        paths.push({ title: 'Manufacturer', url: '' });
      }
      paths.push({ title: customTitle, url: location.pathname });
      return paths;
    }

    return paths;
  };

  const breadcrumbs = generateBreadcrumbs();

  const todayDateObj = new Date();
  const today = todayDateObj.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  // --- SEARCH FILTERING LOGIC (Updated for Level 2) ---
  // --- 💡 SEARCH FILTERING & GRANULAR ACCESS LOGIC ---
  const accessibleLinks = React.useMemo(() => {
    const links = [...DATA.quickLinks.map(link => ({ title: link.name, url: link.url, icon: link.icon }))];
    
    DATA.navMain.forEach(group => {
      group.items.forEach(item => {
        if (item.items) {
          item.items.forEach(lvl2 => {
            if (!hasAccess(lvl2.url)) return; // 👈 Access Check (Level 2)
            links.push({ title: `${item.title} - ${lvl2.title}`, url: lvl2.url, icon: group.icon });
          });
        } else {
          if (!hasAccess(item.url)) return; // 👈 Access Check (Level 1)
          links.push({ title: item.title, url: item.url, icon: group.icon });
        }
      });
    });
    return links;
  }, [hasAccess]);

  const filteredQuickLinks = DATA.quickLinks.filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()));
  
  const searchResults = searchQuery ? accessibleLinks.filter(link => link.title.toLowerCase().includes(searchQuery.toLowerCase())) : [];

  const filteredNavMain = DATA.navMain.map(group => {
    const matchesGroupTitle = group.title.toLowerCase().includes(searchQuery.toLowerCase());
    
    const filteredLevel1 = group.items.map(subItem => {
      if (subItem.items) {
        // Level 2
        const filteredLevel2 = subItem.items.filter(lvl2 => {
          if (!hasAccess(lvl2.url)) return false; // 👈 Access Check
          return matchesGroupTitle || subItem.title.toLowerCase().includes(searchQuery.toLowerCase()) || lvl2.title.toLowerCase().includes(searchQuery.toLowerCase());
        });
        if (filteredLevel2.length > 0) return { ...subItem, items: filteredLevel2 };
        return null;
      } else {
        // Level 1
        if (!hasAccess(subItem.url)) return null; // 👈 Access Check
        const matchesItem = matchesGroupTitle || subItem.title.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesItem ? subItem : null;
      }
    }).filter(Boolean);

    return { ...group, items: filteredLevel1, isSearchMatch: matchesGroupTitle || filteredLevel1.length > 0 };
  }).filter(group => group.isSearchMatch && group.items.length > 0);

  return (
    <TooltipProvider delayDuration={0}>
      <SidebarProvider open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
        <Sidebar
          collapsible="icon"
          className="border-none !bg-[#f2fcf5] dark:!bg-zinc-950 !opacity-100 z-[60] transition-[width] duration-300 ease-in-out"
        >
          <FairyLightsStrip count={8} className="pt-0.5" />
          <SidebarHeader className={christmasMode ? 'pt-2 pb-2 px-4' : 'pt-6 pb-2 px-4'}>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  size="lg"
                  className={`relative hover:bg-white/50 dark:hover:bg-zinc-900 cursor-default rounded-2xl transition-all duration-300 !overflow-visible ${
                    christmasMode ? 'bg-white/85 dark:bg-zinc-900/85 border border-[#EAB308]/60 xmas-gold-sparkle' : ''
                  }`}
                >
                  <SidebarChristmasAccent />
                  <div className="relative shrink-0">
                    <SantaHatBadge className="-top-2.5 left-1.5 w-5 h-5" />
                    <DATA.manufacturer.logo className="size-6" />
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight ml-2">
                    <span className="truncate font-bold tracking-tight text-[#3f6212] dark:text-lime-500 text-[15px] md:text-[16px]">
                      {DATA.manufacturer.name}
                    </span>
                    <span className="truncate text-xs font-medium text-[#65a30d] dark:text-lime-600">
                      {DATA.manufacturer.plan}
                    </span>
                  </div>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>

          <SidebarContent className="px-2 mt-4 relative">

            {/* --- SEARCH BAR --- */}
            <div className="px-2 mb-2 relative z-50">
              <div className={`relative flex items-center transition-opacity duration-300 ${!isSidebarOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                <Search className="absolute left-3 text-gray-400 dark:text-gray-500" size={16} />
                <input
                  type="text"
                  placeholder="Search pages..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 focus:border-[#84cc16] dark:focus:border-lime-600 rounded-xl py-2 pl-9 pr-4 text-sm outline-none transition-all dark:text-white shadow-sm"
                />
              </div>

              {/* SEARCH RESULTS DROPDOWN */}
              {searchQuery && isSidebarOpen && (
                <div className="absolute top-full mt-1 left-2 right-2 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl shadow-lg max-h-60 overflow-y-auto py-1 z-50 custom-scrollbar">
                  {searchResults.length > 0 ? (
                    searchResults.map((result) => (
                      <div
                        key={result.url}
                        onClick={() => {
                          navigate(result.url);
                          setSearchQuery(''); 
                        }}
                        className="flex items-center gap-3 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-[#f2fcf5] dark:hover:bg-zinc-700 cursor-pointer transition-colors"
                      >
                        {result.icon && <result.icon size={16} className="text-gray-400 dark:text-gray-500" />}
                        <span className="font-medium">{result.title}</span>
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-3 text-sm text-gray-500 text-center">No pages found</div>
                  )}
                </div>
              )}
            </div>

            {filteredQuickLinks.length > 0 && (
              <SidebarGroup>
                <SidebarGroupLabel className="text-xs font-bold text-gray-400 dark:text-gray-500 tracking-widest uppercase mb-2 ml-2">Overview</SidebarGroupLabel>
                <SidebarMenu>
                  {filteredQuickLinks.map((item) => {
                    const isActive = location.pathname === item.url;
                    return (
                      <SidebarMenuItem key={item.name}>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          tooltip={item.name}
                          onClick={() => {
                            navigate(item.url);
                            if (isMobile) setIsSidebarOpen(false);
                          }}
                          className={`cursor-pointer transition-all duration-300 py-6 rounded-full mb-1 ${isActive
                            ? 'bg-white dark:bg-zinc-900 shadow-sm text-[#3f6212] dark:text-lime-500 font-bold ring-1 ring-gray-200/50 dark:ring-zinc-800'
                            : 'text-gray-500 dark:text-gray-400 hover:text-[#3f6212] dark:hover:text-lime-500 hover:bg-white/60 dark:hover:bg-zinc-900/50'
                            }`}
                        >
                          <div className="flex items-center gap-3 px-2">
                            <item.icon className={isActive ? "text-[#65a30d] dark:text-lime-500" : ""} size={22} />
                            <span className="text-base">{item.name}</span>
                          </div>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroup>
            )}

            {filteredNavMain.length > 0 && (
              <SidebarGroup className={filteredQuickLinks.length > 0 ? "mt-2" : ""}>
                <SidebarGroupLabel className="text-xs font-bold text-gray-400 dark:text-gray-500 tracking-widest uppercase mb-2 ml-2">Management</SidebarGroupLabel>
                <SidebarMenu>
                  {filteredNavMain.map((item) => {

                    // 💡 Updated to support nested checking
                    const isGroupActive = item.items.some((sub) => {
                        if (sub.items) {
                            return sub.items.some(lvl2 => lvl2.url === location.pathname);
                        }
                        return sub.url === location.pathname;
                    });
                    
                    const isOpen = searchQuery.length > 0 ? true : isGroupActive;

                    return (
                      <Collapsible key={item.title + (searchQuery ? '-open' : '')} asChild defaultOpen={isOpen} className="group/collapsible mb-1">
                        <SidebarMenuItem>
                          <CollapsibleTrigger asChild>
                            <SidebarMenuButton tooltip={item.title} className="text-gray-500 dark:text-gray-400 hover:text-[#3f6212] dark:hover:text-lime-500 hover:bg-white/60 dark:hover:bg-zinc-900/50 py-6 rounded-full transition-all duration-300">
                              <div className="flex items-center gap-3 px-2 w-full">
                                {item.icon && <item.icon size={22} />}
                                <span className="text-base font-medium">{item.title}</span>
                                <ChevronRight className="ml-auto transition-transform duration-300 group-data-[state=open]/collapsible:rotate-90 opacity-50" />
                              </div>
                            </SidebarMenuButton>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <SidebarMenuSub className="border-l-2 border-gray-200 dark:border-zinc-800 ml-6 pl-4 mt-2 space-y-1">
                              
                              {item.items.map((subItem) => {

                                // 💡 LEVEL 2 RENDERING LOGIC
                                if (subItem.items) {
                                  const isLvl2GroupActive = subItem.items.some(lvl2 => lvl2.url === location.pathname);
                                  const isLvl2Open = searchQuery.length > 0 ? true : isLvl2GroupActive;

                                  return (
                                    <Collapsible key={subItem.title + '-nested'} asChild defaultOpen={isLvl2Open} className="group/sub-collapsible mb-1">
                                      <SidebarMenuSubItem>
                                        <CollapsibleTrigger asChild>
                                          <SidebarMenuSubButton className="flex justify-between w-full cursor-pointer py-5 rounded-full transition-all duration-300 text-gray-500 dark:text-gray-400 hover:text-[#3f6212] dark:hover:text-lime-500 hover:bg-white/40 dark:hover:bg-zinc-900/40">
                                            <span className="text-sm font-medium px-1">{subItem.title}</span>
                                            <ChevronRight className="h-4 w-4 mr-2 transition-transform duration-300 group-data-[state=open]/sub-collapsible:rotate-90 opacity-50" />
                                          </SidebarMenuSubButton>
                                        </CollapsibleTrigger>
                                        <CollapsibleContent>
                                          <SidebarMenuSub className="border-l-2 border-gray-200 dark:border-zinc-800">
                                            {subItem.items.map((lvl2) => {
                                              const isLvl2Active = location.pathname === lvl2.url;
                                              return (
                                                <SidebarMenuSubItem key={lvl2.title}>
                                                  <SidebarMenuSubButton
                                                    asChild
                                                    isActive={isLvl2Active}
                                                    onClick={() => {
                                                      navigate(lvl2.url);
                                                      if (isMobile) setIsSidebarOpen(false);
                                                    }}
                                                    className={`cursor-pointer py-4 rounded-full transition-all duration-300 ${
                                                      isLvl2Active
                                                        ? 'text-[#3f6212] dark:text-lime-500 font-bold bg-white dark:bg-zinc-900 shadow-sm ring-1 ring-gray-200/50 dark:ring-zinc-800'
                                                        : 'text-gray-500 dark:text-gray-400 hover:text-[#65a30d] dark:hover:text-lime-400 hover:bg-white/40 dark:hover:bg-zinc-900/40'
                                                    }`}
                                                  >
                                                    <div className="px-2">
                                                      <span className="text-[13px]">{lvl2.title}</span>
                                                    </div>
                                                  </SidebarMenuSubButton>
                                                </SidebarMenuSubItem>
                                              )
                                            })}
                                          </SidebarMenuSub>
                                        </CollapsibleContent>
                                      </SidebarMenuSubItem>
                                    </Collapsible>
                                  );
                                }

                                // 💡 LEVEL 1 RENDERING LOGIC (Original)
                                const isSubActive = location.pathname === subItem.url;
                                return (
                                  <SidebarMenuSubItem key={subItem.title}>
                                    <SidebarMenuSubButton
                                      asChild
                                      isActive={isSubActive}
                                      onClick={() => {
                                        navigate(subItem.url);
                                        if (isMobile) setIsSidebarOpen(false);
                                      }}
                                      className={`cursor-pointer py-4 rounded-full transition-all duration-300 ${isSubActive
                                        ? 'text-[#3f6212] dark:text-lime-500 font-bold bg-white dark:bg-zinc-900 shadow-sm ring-1 ring-gray-200/50 dark:ring-zinc-800'
                                        : 'text-gray-500 dark:text-gray-400 hover:text-[#65a30d] dark:hover:text-lime-400 hover:bg-white/40 dark:hover:bg-zinc-900/40'
                                        }`}
                                    >
                                      <div className="px-2">
                                        <span className="text-sm">{subItem.title}</span>
                                      </div>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                );
                              })}
                            </SidebarMenuSub>
                          </CollapsibleContent>
                        </SidebarMenuItem>
                      </Collapsible>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroup>
            )}

          </SidebarContent>

          <SidebarRail />
        </Sidebar>

        <SidebarInset className="bg-[#f2fcf5] dark:bg-zinc-950 relative flex flex-col h-screen overflow-hidden p-2 md:p-4 w-full">

          <header className="flex h-14 bg-white/70 dark:bg-zinc-900/70 backdrop-blur-2xl border border-white dark:border-zinc-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl shrink-0 items-center justify-between gap-2 absolute top-2 left-2 right-2 md:top-4 md:left-4 md:right-4 z-40 px-3 md:px-4 transition-all">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="text-gray-400 hover:text-[#3f6212] dark:hover:text-lime-500 transition-colors" />
              <Separator orientation="vertical" className="mr-1 md:mr-2 h-5 bg-gray-200 dark:bg-zinc-700" />

              <Breadcrumb>
                <BreadcrumbList>
                  {breadcrumbs.map((crumb, index) => {
                    const isLast = index === breadcrumbs.length - 1;
                    const isFirst = index === 0;

                    return (
                      <React.Fragment key={`${crumb.title}-${index}`}>
                        <BreadcrumbItem className={isFirst ? "hidden lg:block" : ""}>
                          {isLast ? (
                            <BreadcrumbPage className="font-bold text-[#3f6212] dark:text-lime-500 tracking-tight text-sm md:text-base line-clamp-1 max-w-[150px] sm:max-w-xs md:max-w-none">
                              {crumb.title}
                            </BreadcrumbPage>
                          ) : (
                            <BreadcrumbLink 
                              className={`font-medium transition-colors ${crumb.url ? 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 cursor-pointer' : 'text-gray-400 dark:text-gray-500 cursor-default hover:text-gray-400'}`}
                              onClick={() => crumb.url ? navigate(crumb.url) : undefined}
                            >
                              {crumb.title}
                            </BreadcrumbLink>
                          )}
                        </BreadcrumbItem>
                        
                        {!isLast && (
                          <BreadcrumbSeparator className={isFirst ? "hidden lg:block text-gray-300 dark:text-gray-600" : "text-gray-300 dark:text-gray-600"} />
                        )}
                      </React.Fragment>
                    );
                  })}
                </BreadcrumbList>
              </Breadcrumb>
            </div>

            <div className="flex items-center gap-2 sm:gap-4 md:mr-2">
              <p className="hidden md:block text-sm font-medium p-4 dark:text-white">{today}</p>

              {/* 💡 NEW: MODULE SWITCHER UI  */}
              {accessibleModules.length > 1 && (
                <>
                  <DropdownMenu>
                    <DropdownMenuTrigger className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-zinc-800/50 hover:bg-gray-100 dark:hover:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl transition-all focus:outline-none group">
                      <LayoutGrid size={18} className="text-gray-600 dark:text-gray-300 group-hover:text-[#3f6212] dark:group-hover:text-lime-500 transition-colors" />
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
                              ? 'bg-[#84cc16]/10 text-[#3f6212] dark:bg-lime-500/10 dark:text-lime-400 pointer-events-none'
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
                className="p-2 flex-shrink-0 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 transition-colors text-gray-600 dark:text-gray-400 focus:outline-none"
              >
                {isDark ? <Sun size={18} className="text-yellow-500" /> : <Moon size={18} />}
              </button>

              <Separator orientation="vertical" className="h-6 bg-gray-200 dark:bg-zinc-700 hidden sm:block" />

              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 focus:outline-none group">
                  <Avatar className="h-8 w-8 md:h-9 md:w-9 rounded-xl border border-gray-200 dark:border-zinc-800 shadow-sm transition-transform group-hover:scale-105">
                    <AvatarFallback className="rounded-xl bg-[#84cc16]/20 text-[#3f6212] dark:text-lime-400 font-bold text-xs md:text-sm">
                      {currentUsername.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden lg:grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-bold text-gray-800 dark:text-gray-200 mb-0.5">{currentUsername}</span>
                    <span className="truncate text-[10px] font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase leading-none">{currentUserRole}</span>
                  </div>
                  <ChevronDown className="size-4 text-gray-400 hidden lg:block transition-transform group-data-[state=open]:rotate-180" />
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  className="w-56 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-gray-100 dark:border-zinc-800 shadow-xl p-2 mt-2 z-[70]"
                  align="end"
                >
                  <DropdownMenuLabel className="p-0 font-normal">
                    <div className="flex items-center gap-3 px-2 py-3 text-left text-sm">
                      <Avatar className="h-10 w-10 rounded-xl">
                        <AvatarFallback className="rounded-xl bg-[#84cc16]/20 text-[#3f6212] dark:text-lime-400 font-bold">
                          {currentUsername.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="grid flex-1 text-left text-sm leading-tight">
                        <span className="truncate font-bold text-gray-900 dark:text-gray-100">{currentUsername}</span>
                        <span className="truncate text-[10px] font-bold tracking-wider uppercase text-gray-500 dark:text-gray-400 mt-0.5">{currentUserRole}</span>
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-gray-100 dark:bg-zinc-800 my-1" />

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

          <div className="flex-1 mt-[4.5rem] md:mt-20 bg-white dark:bg-zinc-900 rounded-[1.5rem] md:rounded-[2rem] shadow-[0_0_40px_rgb(0,0,0,0.02)] border border-gray-100 dark:border-zinc-800 overflow-hidden relative flex flex-col transition-colors duration-300">
            <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-zinc-700 hover:scrollbar-thumb-gray-300 dark:hover:scrollbar-thumb-zinc-600">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 15, scale: 0.98, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="h-full w-full"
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