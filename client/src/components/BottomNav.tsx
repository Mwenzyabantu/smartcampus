import { Home, Map, User, Settings, Briefcase, CalendarClock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  const { user } = useAuth();

  const baseNavItems = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'map', label: 'Map', icon: Map },
  ];

  const roleSpecificItems = [];

  if (user?.role === 'admin') {
    roleSpecificItems.push({ id: 'admin', label: 'Admin', icon: Settings });
  }

  if (user?.role === 'business_owner') {
    roleSpecificItems.push({ id: 'my-business', label: 'My Biz', icon: Briefcase });
  }

  if (user?.role === 'event_organizer') {
    roleSpecificItems.push({ id: 'my-events', label: 'My Events', icon: CalendarClock });
  }

  roleSpecificItems.push({ id: 'profile', label: 'Profile', icon: User });

  const navItems = [...baseNavItems, ...roleSpecificItems];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50">
      <div className="flex items-center justify-around h-12 px-1">
        {navItems.map(({ id, icon: Icon, label }) => (
          <Button
            key={id}
            variant="ghost"
            size="sm"
            onClick={() => onTabChange(id)}
            className={`flex flex-col items-center gap-0.5 flex-1 h-auto py-1 min-h-[44px] ${
              activeTab === id ? 'text-primary' : 'text-muted-foreground'
            }`}
            data-testid={`button-nav-${id}`}
          >
            <Icon className={`h-4 w-4 ${activeTab === id ? 'fill-primary' : ''}`} />
            <span className="text-[11px]">{label}</span>
          </Button>
        ))}
      </div>
    </nav>
  );
}