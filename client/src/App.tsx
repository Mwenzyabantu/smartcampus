import { queryClient, apiRequest } from "./lib/queryClient";
import { QueryClientProvider, useMutation } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BottomNav } from "@/components/BottomNav";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { AuthModal } from "@/components/AuthModal";
import { useToast } from "@/hooks/use-toast";
import { LogOut, User, Bell, Settings } from "lucide-react";
import { AuthProvider, useAuthModal } from "@/contexts/AuthContext";
import DashboardPage from "@/pages/DashboardPage";
import MapPage from "@/pages/MapPage";
import RoomsPage from "@/pages/RoomsPage";
import BusinessesPage from "@/pages/BusinessesPage";
import EventsPage from "@/pages/EventsPage";
import ProfilePage from "@/pages/ProfilePage";
import SettingsPage from "@/pages/SettingsPage";
import NotificationsPage from "@/pages/NotificationsPage";
import AdminPage from "@/pages/AdminPage";
import MyBusinessPage from "@/pages/MyBusinessPage";
import MyEventsPage from "@/pages/MyEventsPage";
import BusinessSetupPage from "@/pages/BusinessSetupPage";
import BusinessPage from "@/pages/BusinessPage";

function Router() {
  const { user, isAuthenticated } = useAuth();
  const [currentPage, setCurrentPage] = useState<'dashboard' | 'map' | 'rooms' | 'businesses' | 'events' | 'profile' | 'admin' | 'my-business' | 'my-events' | 'settings' | 'notifications' | 'business-setup' | 'business'>('dashboard');
  const { authModalOpen, setAuthModalOpen } = useAuthModal();
  const { toast } = useToast();

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/auth/logout", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({ title: "Logged out successfully" });
      setCurrentPage('dashboard');
    },
  });

  const handleTabChange = (tab: string) => {
    if (tab === 'map') setCurrentPage('map');
    else if (tab === 'rooms') setCurrentPage('rooms');
    else if (tab === 'businesses') setCurrentPage('businesses');
    else if (tab === 'events') setCurrentPage('events');
    else if (tab === 'profile') setCurrentPage('profile');
    else if (tab === 'admin') setCurrentPage('admin');
    else if (tab === 'my-business') setCurrentPage('my-business');
    else if (tab === 'my-events') setCurrentPage('my-events');
    else if (tab === 'settings') setCurrentPage('settings');
    else if (tab === 'notifications') setCurrentPage('notifications');
    else setCurrentPage('dashboard');
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return (
          <DashboardPage
            onNavigateToMap={() => setCurrentPage('map')}
            onNavigateToRooms={() => setCurrentPage('rooms')}
            onNavigateToBusinesses={() => setCurrentPage('businesses')}
            onNavigateToEvents={() => setCurrentPage('events')}
            onNavigateToBusinessPage={() => setCurrentPage('business')}
          />
        );
      case 'map':
        return <MapPage />;
      case 'rooms':
        return <RoomsPage />;
      case 'businesses':
        return <BusinessesPage />;
      case 'events':
        return <EventsPage />;
      case 'profile':
        return <ProfilePage onNavigateToSettings={() => setCurrentPage('settings')} />;
      case 'admin':
        return <AdminPage />;
      case 'my-business':
        return <MyBusinessPage onNavigateToProfile={() => setCurrentPage('profile')} onNavigateToSetup={() => setCurrentPage('business-setup')} />;
      case 'business-setup':
        return <BusinessSetupPage onBack={() => setCurrentPage('my-business')} onViewMap={() => setCurrentPage('map')} onNavigateToBusiness={() => setCurrentPage('business')} />;
      case 'business':
        return <BusinessPage onBack={() => setCurrentPage('my-business')} />;
      case 'my-events':
        return <MyEventsPage />;
      case 'settings':
        return <SettingsPage onBack={() => setCurrentPage('profile')} />;
      case 'notifications':
        return (
          <NotificationsPage 
            onBack={() => setCurrentPage('dashboard')} 
            onNavigate={(page) => setCurrentPage(page)}
          />
        );
      default:
        return <DashboardPage
          onNavigateToMap={() => setCurrentPage('map')}
          onNavigateToRooms={() => setCurrentPage('rooms')}
          onNavigateToBusinesses={() => setCurrentPage('businesses')}
          onNavigateToEvents={() => setCurrentPage('events')}
          onNavigateToBusinessPage={() => setCurrentPage('business')}
        />;
    }
  };

  const activeTab = currentPage;

  return (
    <>
      <div className="flex flex-col h-screen bg-background">
        <header className="flex items-center justify-between px-3 py-2 border-b bg-background/95 backdrop-blur-sm z-10 sticky top-0">
            <div 
              className="flex items-center gap-2 cursor-pointer hover-elevate active-elevate-2 p-1.5 -m-1.5 rounded-lg"
              onClick={() => setCurrentPage('dashboard')}
              data-testid="button-home"
            >
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-white">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
                  <circle cx="12" cy="10" r="3"/>
                </svg>
              </div>
              <div>
                <h1 className="text-base font-serif font-bold leading-none">CampusMap</h1>
                <p className="text-[11px] text-muted-foreground">CBU Navigator</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <ThemeToggle />
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setCurrentPage('notifications')}
                className="relative"
                data-testid="button-notifications"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-background" />
              </Button>
              {isAuthenticated && user && (
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setCurrentPage('settings')}
                  data-testid="button-settings"
                >
                  <Settings className="h-5 w-5" />
                </Button>
              )}
              {isAuthenticated && user ? (
                <>
                  <div 
                    className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted text-xs cursor-pointer hover:bg-muted/80 transition-colors" 
                    onClick={() => setCurrentPage('profile')}
                    data-testid="user-info"
                  >
                    <User className="h-3.5 w-3.5" />
                    <span data-testid="text-username">{user.firstName || user.email}</span>
                    {user.role === 'admin' && (
                      <span className="px-1.5 py-0.5 text-[11px] rounded bg-primary text-primary-foreground" data-testid="badge-admin">
                        Admin
                      </span>
                    )}
                    {user.role === 'business_owner' && (
                      <span className="px-1.5 py-0.5 text-[11px] rounded bg-secondary text-secondary-foreground" data-testid="badge-business">
                        Business
                      </span>
                    )}
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => logoutMutation.mutate()}
                    disabled={logoutMutation.isPending}
                    data-testid="button-logout"
                  >
                    <LogOut className="h-4 w-4" />
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setAuthModalOpen(true)}
                  data-testid="button-login"
                >
                  Login
                </Button>
              )}
            </div>
        </header>

        <main className="flex-1 overflow-hidden">
          {renderPage()}
        </main>

        <BottomNav activeTab={activeTab} onTabChange={handleTabChange} />
      </div>

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Router />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;