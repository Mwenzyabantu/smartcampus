import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, DoorOpen, Store, Calendar, Navigation, TrendingUp, LayoutGrid } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { StatsCardSkeleton } from "@/components/skeletons/StatsCardSkeleton";
import { RoomCardSkeleton } from "@/components/skeletons/RoomCardSkeleton";
import { BusinessCardSkeleton } from "@/components/skeletons/BusinessCardSkeleton";
import { EventCardSkeleton } from "@/components/skeletons/EventCardSkeleton";
import type { Room, Business, Event, User } from "@shared/schema";

interface DashboardPageProps {
  onNavigateToMap: () => void;
  onNavigateToRooms: () => void;
  onNavigateToBusinesses: () => void;
  onNavigateToEvents: () => void;
}

interface DashboardStats {
  availableRooms: number;
  totalBusinesses: number;
  upcomingEvents: number;
}

export default function DashboardPage({
  onNavigateToMap,
  onNavigateToRooms,
  onNavigateToBusinesses,
  onNavigateToEvents
}: DashboardPageProps) {
  const [, setLocation] = useLocation();
  const { data: user } = useQuery<User>({
    queryKey: ['/api/auth/user'],
  });

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ['/api/dashboard/stats'],
  });

  const { data: rooms = [], isLoading: roomsLoading } = useQuery<Room[]>({
    queryKey: ['/api/rooms'],
  });

  const { data: businesses = [], isLoading: businessesLoading } = useQuery<Business[]>({
    queryKey: ['/api/businesses'],
  });

  const { data: events = [], isLoading: eventsLoading } = useQuery<Event[]>({
    queryKey: ['/api/events'],
  });

  const freeRooms = rooms.filter(r => r.status === 'free').slice(0, 2);
  const featuredBusinesses = businesses.filter(b => b.status === 'live').slice(0, 3);
  const upcomingEvents = events.filter(e => e.status === 'live').slice(0, 3);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto pb-16 lg:pb-4">
      {/* Header Stats */}
      <div className="p-3 bg-gradient-to-br from-primary/10 via-background to-secondary/5">
        <h1 className="text-lg font-serif font-bold mb-2">Welcome back {user?.firstName || ""}!</h1>
        
        <div className="grid grid-cols-3 gap-2">
          {statsLoading ? (
            <>
              <StatsCardSkeleton />
              <StatsCardSkeleton />
              <StatsCardSkeleton />
            </>
          ) : (
            <>
              <Card 
                className="aspect-square flex flex-col items-center justify-center p-1 text-center shadow-sm cursor-pointer hover-elevate active-elevate-2 transition-shadow overflow-hidden" 
                data-testid="stat-available-rooms"
                onClick={() => scrollToSection('available-rooms-section')}
              >
                <div className="text-xl font-bold text-primary leading-none">{stats?.availableRooms || 0}</div>
                <div className="text-[10px] sm:text-[11px] text-muted-foreground mt-1 leading-tight px-1">Available Rooms</div>
              </Card>
              <Card 
                className="aspect-square flex flex-col items-center justify-center p-1 text-center shadow-sm cursor-pointer hover-elevate active-elevate-2 transition-shadow overflow-hidden" 
                data-testid="stat-businesses"
                onClick={() => scrollToSection('featured-businesses-section')}
              >
                <div className="text-xl font-bold text-secondary leading-none">{stats?.totalBusinesses || 0}</div>
                <div className="text-[10px] sm:text-[11px] text-muted-foreground mt-1 leading-tight px-1">Nearby Businesses</div>
              </Card>
              <Card 
                className="aspect-square flex flex-col items-center justify-center p-1 text-center shadow-sm cursor-pointer hover-elevate active-elevate-2 transition-shadow overflow-hidden" 
                data-testid="stat-events"
                onClick={() => scrollToSection('upcoming-events-section')}
              >
                <div className="text-xl font-bold text-chart-3 leading-none">{stats?.upcomingEvents || 0}</div>
                <div className="text-[10px] sm:text-[11px] text-muted-foreground mt-1 leading-tight px-1">Upcoming Events</div>
              </Card>
            </>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-3">
        <h2 className="text-base font-semibold mb-2">Quick Actions</h2>
        <div className="grid grid-cols-2 gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={onNavigateToMap}
            className="h-14 flex-col gap-1"
            data-testid="button-quick-map"
          >
            <MapPin className="h-4 w-4" />
            <span className="text-xs">View Map</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onNavigateToRooms}
            className="h-14 flex-col gap-1"
            data-testid="button-quick-rooms"
          >
            <DoorOpen className="h-4 w-4" />
            <span className="text-xs">Find Rooms</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onNavigateToBusinesses}
            className="h-14 flex-col gap-1"
            data-testid="button-quick-businesses"
          >
            <Store className="h-4 w-4" />
            <span className="text-xs">Businesses</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setLocation("/businesses")}
            className="h-14 flex-col gap-1"
            data-testid="button-quick-businesses-page"
          >
            <LayoutGrid className="h-4 w-4" />
            <span className="text-xs">Business Pages</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setLocation("/business/1")}
            className="h-14 flex-col gap-1"
            data-testid="button-quick-business-page"
          >
            <Store className="h-4 w-4" />
            <span className="text-xs">Business Page</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onNavigateToEvents}
            className="h-14 flex-col gap-1"
            data-testid="button-quick-events"
          >
            <Calendar className="h-4 w-4" />
            <span className="text-xs">Events</span>
          </Button>
        </div>
      </div>

      {/* Nearby Available Rooms */}
      <div id="available-rooms-section" className="px-3 pb-3">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-base font-semibold">Available Rooms Nearby</h2>
          <Button variant="ghost" size="sm" onClick={onNavigateToRooms} data-testid="button-view-all-rooms">
            View All
          </Button>
        </div>
        <div className="space-y-2">
          {roomsLoading ? (
            <>
              <RoomCardSkeleton />
              <RoomCardSkeleton />
            </>
          ) : (
            <>
              {freeRooms.map(room => (
                <Card 
                  key={room.id} 
                  className="p-3 shadow-sm hover-elevate active-elevate-2 transition-shadow shadow-hover-md shadow-active-lg cursor-pointer" 
                  data-testid={`room-card-${room.id}`}
                  onClick={onNavigateToMap}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-mono font-semibold text-sm">{room.roomNumber}</h3>
                        <Badge className="bg-primary/10 text-primary text-[11px]">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary mr-1" />
                          Free
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{room.building}</p>
                      {room.distance && <p className="text-[11px] text-muted-foreground mt-0.5">{room.distance}</p>}
                    </div>
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigateToMap();
                      }} 
                      data-testid={`button-navigate-room-${room.id}`}
                    >
                      <Navigation className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </>
          )}
        </div>
      </div>

      {/* Featured Businesses */}
      <div id="featured-businesses-section" className="px-3 pb-3">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-base font-semibold">Featured Businesses</h2>
          <Button variant="ghost" size="sm" onClick={onNavigateToBusinesses} data-testid="button-view-all-businesses">
            View All
          </Button>
        </div>
        <div className="space-y-2">
          {businessesLoading ? (
            <>
              <BusinessCardSkeleton />
              <BusinessCardSkeleton />
            </>
          ) : (
            <>
              {featuredBusinesses.map((business, index) => (
                <Card 
                  key={business.id} 
                  className="p-3 shadow-sm hover-elevate active-elevate-2 transition-shadow shadow-hover-md shadow-active-lg cursor-pointer" 
                  data-testid={`business-card-${business.id}`}
                  onClick={onNavigateToBusinesses}
                >
                  <div className="flex items-center gap-2">
                    <div className={`h-10 w-10 rounded-lg ${index === 0 ? 'bg-primary/10' : 'bg-secondary/10'} flex items-center justify-center flex-shrink-0`}>
                      <Store className={`h-5 w-5 ${index === 0 ? 'text-primary' : 'text-secondary'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate text-sm">{business.name}</h3>
                      <p className="text-xs text-muted-foreground">{business.hours} • {business.distance}</p>
                    </div>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigateToBusinesses();
                      }} 
                      data-testid={`button-visit-${business.id}`}
                    >
                      Visit
                    </Button>
                  </div>
                </Card>
              ))}
            </>
          )}
        </div>
      </div>

      {/* Upcoming Events */}
      <div id="upcoming-events-section" className="px-3 pb-3">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-base font-semibold">Upcoming Events</h2>
          <Button variant="ghost" size="sm" onClick={onNavigateToEvents} data-testid="button-view-all-events">
            View All
          </Button>
        </div>
        <div className="space-y-2">
          {eventsLoading ? (
            <EventCardSkeleton />
          ) : (
            <>
              {upcomingEvents.map(event => {
                const eventDate = new Date(event.date);
                const day = eventDate.getDate();
                const month = eventDate.toLocaleString('default', { month: 'short' }).toUpperCase();
                
                return (
                  <Card 
                    key={event.id} 
                    className="p-3 shadow-sm hover-elevate active-elevate-2 transition-shadow shadow-hover-md shadow-active-lg cursor-pointer" 
                    data-testid={`event-card-${event.id}`}
                    onClick={onNavigateToEvents}
                  >
                    <div className="flex gap-2">
                      <div className="text-center flex-shrink-0">
                        <div className="text-xl font-bold text-primary">{day}</div>
                        <div className="text-[11px] text-muted-foreground">{month}</div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold truncate text-sm">{event.title}</h3>
                        <p className="text-xs text-muted-foreground">{event.organizer} • {event.time}</p>
                        <Badge variant="secondary" className="mt-1 text-[11px]">{event.category}</Badge>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
