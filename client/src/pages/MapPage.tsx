import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { CampusMap, MapLocation, CampusMapHandle, RouteData } from "@/components/CampusMap";
import { SearchBar } from "@/components/SearchBar";
import { MapControls } from "@/components/MapControls";
import { LocationDetailSheet } from "@/components/LocationDetailSheet";
import { DirectionsPanel } from "@/components/DirectionsPanel";
import { RoomRatingDialog } from "@/components/RoomRatingDialog";
import { AddLocationDialog } from "@/components/AddLocationDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Building2, DoorOpen, Store, MapPin, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { Location } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";

function getLocationIcon(type: 'building' | 'room' | 'business') {
  switch (type) {
    case 'building':
      return <Building2 className="w-4 h-4" />;
    case 'room':
      return <DoorOpen className="w-4 h-4" />;
    case 'business':
      return <Store className="w-4 h-4" />;
  }
}

function getLocationTypeLabel(type: 'building' | 'room' | 'business') {
  switch (type) {
    case 'building':
      return 'Building';
    case 'room':
      return 'Room';
    case 'business':
      return 'Business';
  }
}

export default function MapPage() {
  const mapRef = useRef<CampusMapHandle>(null);
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [pinCoordinates, setPinCoordinates] = useState<[number, number] | null>(null);
  const [shouldShowBusinessPin, setShouldShowBusinessPin] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  
  // Check for business pin coordinates initially (synchronously)
  const [hasPinFromStorage] = useState(() => {
    const storedCoords = localStorage.getItem('businessPinCoords');
    return !!storedCoords;
  });

  // Get coordinates from localStorage (set by BusinessSetupPage)
  useEffect(() => {
    const storedCoords = localStorage.getItem('businessPinCoords');
    if (storedCoords) {
      try {
        const coords = JSON.parse(storedCoords);
        setPinCoordinates([coords.lat, coords.lng]);
        setShouldShowBusinessPin(true);
        // Don't clear yet - wait until pin is actually dropped
      } catch (e) {
        console.log('Could not parse stored coordinates');
        localStorage.removeItem('businessPinCoords');
      }
    }
  }, []);
  
  // Drop pin when coordinates are available and map is ready
  useEffect(() => {
    if (pinCoordinates && mapReady && mapRef.current) {
      mapRef.current.dropPin(pinCoordinates);
      // Clear localStorage after successfully dropping the pin
      localStorage.removeItem('businessPinCoords');
    }
  }, [pinCoordinates, mapReady]);

  const [selectedLocation, setSelectedLocation] = useState<MapLocation | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [ratingDialogOpen, setRatingDialogOpen] = useState(false);
  const [addLocationDialogOpen, setAddLocationDialogOpen] = useState(false);
  const [clickedCoordinates, setClickedCoordinates] = useState<[number, number] | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [userLocation, setUserLocation] = useState<[number, number] | undefined>(undefined);
  const [mapCenter, setMapCenter] = useState<[number, number] | undefined>(undefined);
  const [isGettingLocation, setIsGettingLocation] = useState(true);
  const [selectedTypes, setSelectedTypes] = useState(
    new Set<'building' | 'room' | 'business'>(['building', 'room', 'business'])
  );
  const [showDirections, setShowDirections] = useState(false);
  const [routeData, setRouteData] = useState<RouteData | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const navigationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [walkingSpeed, setWalkingSpeed] = useState(0);
  const previousLocationRef = useRef<[number, number] | undefined>();
  const lastSpeedUpdateRef = useRef<number>(0);

  const { data: locations = [], isLoading } = useQuery<Location[]>({
    queryKey: ['/api/locations'],
    refetchInterval: 10000,
  });

  // Set default map center and request user location
  useEffect(() => {
    // Try to load last saved map center from localStorage
    const savedCenter = localStorage.getItem('mapCenter');
    let center: [number, number];
    
    if (savedCenter) {
      try {
        center = JSON.parse(savedCenter);
      } catch {
        // Fallback to default if localStorage data is corrupted
        center = [-1.9441, 30.0619];
      }
    } else {
      // Default to Kigali, Rwanda (or change to your campus location)
      center = [-1.9441, 30.0619];
    }
    
    setMapCenter(center);

    // If showing a business pin, don't request user location
    if (hasPinFromStorage) {
      setIsGettingLocation(false);
      return;
    }

    // Request user's geolocation automatically (triggers browser permission prompt)
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLoc: [number, number] = [
            position.coords.latitude,
            position.coords.longitude,
          ];
          setUserLocation(userLoc);
          setIsGettingLocation(false);
        },
        () => {
          // Error getting location - just proceed without it
          setIsGettingLocation(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0, // Get fresh location every time
        }
      );
    } else {
      setIsGettingLocation(false);
    }
  }, [hasPinFromStorage]);

  const [hasInitialCentered, setHasInitialCentered] = useState(false);

  // When user location is obtained, fly the map to it ONLY ONCE (unless viewing a pin)
  useEffect(() => {
    if (userLocation && mapRef.current && !hasInitialCentered && !shouldShowBusinessPin) {
      mapRef.current.centerOnUser();
      setHasInitialCentered(true);
      // Also update map center state to reflect current position
      setMapCenter(userLocation);
    }
  }, [userLocation, hasInitialCentered, shouldShowBusinessPin]);
  
  // When pin coordinates are set, center the map on the pin
  useEffect(() => {
    if (pinCoordinates) {
      setMapCenter(pinCoordinates);
      setHasInitialCentered(true);
    }
  }, [pinCoordinates]);

  // Save map center to localStorage whenever it changes
  useEffect(() => {
    if (mapCenter) {
      localStorage.setItem('mapCenter', JSON.stringify(mapCenter));
    }
  }, [mapCenter]);

  // Mark map as ready when center is set and loading is done
  useEffect(() => {
    if (mapCenter && !isLoading && !isGettingLocation) {
      // Give a small delay to ensure map DOM is fully rendered
      const timer = setTimeout(() => {
        setMapReady(true);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [mapCenter, isLoading, isGettingLocation]);

  // Helper function to calculate distance between two coordinates in meters
  const calculateDistance = (coord1: [number, number], coord2: [number, number]) => {
    const [lat1, lon1] = coord1;
    const [lat2, lon2] = coord2;
    const R = 6371000; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Handle real-time navigation tracking
  useEffect(() => {
    if (!isNavigating || !selectedLocation || !navigator.geolocation) return;

    const startTracking = () => {
      navigationIntervalRef.current = setInterval(() => {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const currentPos: [number, number] = [
              position.coords.latitude,
              position.coords.longitude,
            ];
            setUserLocation(currentPos);

            // Calculate walking speed
            const now = Date.now();
            if (previousLocationRef.current && (now - lastSpeedUpdateRef.current) > 3000) {
              const distance = calculateDistance(previousLocationRef.current, currentPos);
              const timeDiffSeconds = (now - lastSpeedUpdateRef.current) / 1000;
              const speed = distance / timeDiffSeconds; // meters per second
              setWalkingSpeed(speed);
              lastSpeedUpdateRef.current = now;
            }
            previousLocationRef.current = currentPos;

            // Check if user deviated from route (more than 50 meters)
            if (routeData) {
              const routeGeometry = routeData.geometry.coordinates;
              let minDistance = Infinity;
              
              for (const coord of routeGeometry) {
                const distance = calculateDistance(currentPos, [coord[1], coord[0]]);
                minDistance = Math.min(minDistance, distance);
              }

              // If user is more than 50 meters off route, recalculate
              if (minDistance > 50) {
                // Auto-recalculate route from current position
                const newRoute = await (mapRef.current?.getDirections(
                  currentPos,
                  selectedLocation.coordinates
                ) as any);
                
                if (newRoute) {
                  setRouteData(newRoute);
                }
              }
            }
          },
          () => {
            // Silently fail - don't show toast during active navigation
          },
          {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0,
          }
        );
      }, 5000); // Check location every 5 seconds during navigation
    };

    startTracking();

    return () => {
      if (navigationIntervalRef.current) {
        clearInterval(navigationIntervalRef.current);
        navigationIntervalRef.current = null;
      }
      previousLocationRef.current = undefined;
      setWalkingSpeed(0);
    };
  }, [isNavigating, selectedLocation, routeData]);

  const mapLocations: MapLocation[] = locations.map(loc => ({
    id: loc.id,
    name: loc.name,
    type: loc.type,
    coordinates: [parseFloat(loc.latitude), parseFloat(loc.longitude)],
    status: loc.status || undefined,
    description: loc.description || undefined,
    details: loc.details || undefined,
  }));

  const handleLocationClick = (location: MapLocation) => {
    setSelectedLocation(location);
    setSheetOpen(true);
    setShowDirections(false);
    setRouteData(null);
    mapRef.current?.clearDirections();
  };

  const handleRateRoom = () => {
    setSheetOpen(false);
    setRatingDialogOpen(true);
  };

  const handleMapClick = (coordinates: [number, number]) => {
    if (user?.role === 'admin') {
      setClickedCoordinates(coordinates);
      setAddLocationDialogOpen(true);
    }
  };

  const handleGetDirections = async () => {
    if (!selectedLocation || !mapRef.current) return;
    
    // Use unknown as intermediate step to avoid direct void to RouteData | null conversion error
    const data = (await (mapRef.current.getDirections(
      userLocation || mapCenter || [0, 0],
      selectedLocation.coordinates
    ) as unknown)) as RouteData | null;
    
    if (data) {
      setRouteData(data);
      setShowDirections(true);
      setSheetOpen(false);
    }
  };

  const toggleType = (type: 'building' | 'room' | 'business') => {
    const newTypes = new Set(selectedTypes);
    if (newTypes.has(type)) {
      newTypes.delete(type);
    } else {
      newTypes.add(type);
    }
    setSelectedTypes(newTypes);
  };

  const filteredLocations = mapLocations.filter(loc => {
    const matchesType = selectedTypes.has(loc.type);
    
    if (!matchesType) return false;
    
    if (!searchQuery.trim()) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      loc.name.toLowerCase().includes(query) ||
      loc.description?.toLowerCase().includes(query) ||
      loc.type.toLowerCase().includes(query)
    );
  });

  return (
    <div className="h-full w-full relative pb-20">
      {isLoading || isGettingLocation || !mapCenter ? (
        <div className="h-full w-full flex items-center justify-center bg-muted/20">
          <div className="text-center space-y-4">
            <Skeleton className="h-16 w-16 rounded-full mx-auto" data-testid="skeleton-map-loader" />
            <p className="text-sm text-muted-foreground">
              {isGettingLocation ? 'Getting your location...' : 'Loading map...'}
            </p>
          </div>
        </div>
      ) : (
        <>
          {!sheetOpen && !showDirections && (
            <div className="absolute top-4 left-4 right-20 z-[1000] space-y-2 max-w-md">
              <SearchBar onSearch={setSearchQuery} />
              
              <div className="flex gap-1.5 flex-wrap items-center">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="secondary" size="sm" className="h-5 rounded-md shadow-sm bg-background/95 backdrop-blur-sm text-[10px] px-2 border border-primary/10">
                      <Info className="h-3 w-3 mr-1 text-primary" />
                      Legend
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-48 p-2 rounded-xl">
                    <div className="space-y-2">
                      <h4 className="font-bold text-xs border-b pb-1">Map Legend</h4>
                      <div className="grid gap-1.5">
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 w-2.5 rounded-full bg-[#10b981]" />
                          <span className="text-[10px] font-medium">Free / Available</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 w-2.5 rounded-full bg-[#ef4444]" />
                          <span className="text-[10px] font-medium">Occupied / Busy</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 w-2.5 rounded-full bg-[#a855f7]" />
                          <span className="text-[10px] font-medium">Business / Store</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 w-2.5 rounded-full bg-[#9ca3af]" />
                          <span className="text-[10px] font-medium">Unknown / Closed</span>
                        </div>
                      </div>
                    </div>
                  </PopoverContent>
                </Popover>

                <Badge
                  variant={selectedTypes.has('building') ? 'default' : 'outline'}
                  className="toggle-elevate cursor-pointer text-[9px] h-5 rounded-md border-primary/10"
                  onClick={() => toggleType('building')}
                  data-testid="filter-building"
                >
                  <Building2 className="w-2.5 h-2.5 mr-1" />
                  Buildings
                </Badge>
                <Badge
                  variant={selectedTypes.has('room') ? 'default' : 'outline'}
                  className="toggle-elevate cursor-pointer text-[9px] h-5 rounded-md border-primary/10"
                  onClick={() => toggleType('room')}
                  data-testid="filter-room"
                >
                  <DoorOpen className="w-2.5 h-2.5 mr-1" />
                  Rooms
                </Badge>
                <Badge
                  variant={selectedTypes.has('business') ? 'default' : 'outline'}
                  className="toggle-elevate cursor-pointer text-[9px] h-5 rounded-md border-primary/10"
                  onClick={() => toggleType('business')}
                  data-testid="filter-business"
                >
                  <Store className="w-2.5 h-2.5 mr-1" />
                  Businesses
                </Badge>
              </div>
            </div>
          )}

          {searchQuery && filteredLocations.length > 0 && (
            <div className="absolute top-4 left-4 right-20 z-[1000] space-y-2 max-w-md mt-20">
              <div className="bg-background/95 backdrop-blur-sm rounded-lg border shadow-lg overflow-hidden">
                <div className="bg-muted/50 px-4 py-3 border-b flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                  <p className="text-muted-foreground font-medium text-sm">
                    {filteredLocations.length} location{filteredLocations.length !== 1 ? 's' : ''} found
                  </p>
                </div>
                <div className="space-y-1 max-h-56 overflow-y-auto p-2">
                  {filteredLocations.slice(0, 5).map((loc) => {
                    const getTypeBadgeColor = (type: string) => {
                      switch (type) {
                        case 'building':
                          return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300';
                        case 'room':
                          return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300';
                        case 'business':
                          return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300';
                        default:
                          return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
                      }
                    };

                    const getStatusBadgeColor = (status?: string) => {
                      switch (status) {
                        case 'free':
                          return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300';
                        case 'occupied':
                          return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300';
                        case 'unknown':
                          return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400';
                        default:
                          return '';
                      }
                    };

                    return (
                      <button
                        key={loc.id}
                        onClick={() => handleLocationClick(loc)}
                        className="w-full text-left p-3 rounded-md hover:bg-muted/80 active:bg-muted/60 transition-colors border border-transparent hover:border-border/50"
                        data-testid={`result-location-${loc.id}`}
                      >
                        <div className="flex items-start gap-3">
                          {/* Icon Container */}
                          <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-0.5 ${getTypeBadgeColor(loc.type)}`}>
                            {getLocationIcon(loc.type)}
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <p className="font-semibold text-sm leading-tight truncate">{loc.name}</p>
                            </div>

                            {/* Description */}
                            {loc.description && (
                              <p className="text-xs text-muted-foreground truncate mb-2">{loc.description}</p>
                            )}

                            {/* Badges Row */}
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant="outline" className={`text-xs font-medium ${getTypeBadgeColor(loc.type)} border-0`}>
                                {getLocationTypeLabel(loc.type)}
                              </Badge>
                              {loc.status && (
                                <Badge variant="outline" className={`text-xs font-medium ${getStatusBadgeColor(loc.status)} border-0`}>
                                  {loc.status === 'free' ? '✓ Free' : loc.status === 'occupied' ? '● In Use' : 'Unknown'}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                  {filteredLocations.length > 5 && (
                    <div className="px-3 py-2 text-center">
                      <p className="text-xs text-muted-foreground">
                        +{filteredLocations.length - 5} more location{filteredLocations.length - 5 !== 1 ? 's' : ''}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          {searchQuery && filteredLocations.length === 0 && (
            <div className="absolute top-4 left-4 right-20 z-[1000] space-y-2 max-w-md mt-20">
              <div className="bg-background/95 backdrop-blur-sm rounded-lg border shadow-lg p-4 text-center">
                <MapPin className="w-5 h-5 text-muted-foreground mx-auto mb-2 opacity-50" />
                <p className="text-sm text-muted-foreground">No locations found matching "{searchQuery}"</p>
              </div>
            </div>
          )}

          {!sheetOpen && !showDirections && (
            <div className="absolute top-24 right-4 z-[1000] sm:top-20">
              <MapControls
                onZoomIn={() => mapRef.current?.zoomIn()}
                onZoomOut={() => mapRef.current?.zoomOut()}
                onLocate={() => mapRef.current?.centerOnUser()}
                onLayerSwitch={() => mapRef.current?.switchLayer()}
              />
            </div>
          )}

          <CampusMap
            ref={mapRef}
            locations={filteredLocations}
            center={mapCenter}
            userLocation={userLocation}
            onLocationUpdate={setUserLocation}
            onLocationClick={handleLocationClick}
            adminMode={user?.role === 'admin' || false}
            onMapClick={handleMapClick}
          />
        </>
      )}

      <LocationDetailSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          location={selectedLocation}
          onNavigate={handleGetDirections}
          onRate={selectedLocation?.type === 'room' ? handleRateRoom : undefined}
        />

      <DirectionsPanel 
        open={showDirections}
        onOpenChange={(open) => {
          setShowDirections(open);
          if (!open) {
            setRouteData(null);
            setIsNavigating(false);
            mapRef.current?.clearDirections();
          }
        }}
        destination={selectedLocation}
        routeData={routeData || undefined}
        onNavigatingChange={setIsNavigating}
        userLocation={userLocation}
        walkingSpeed={walkingSpeed}
      />

      {selectedLocation?.type === 'room' && (
        <RoomRatingDialog
          open={ratingDialogOpen}
          onOpenChange={setRatingDialogOpen}
          roomId={selectedLocation.id}
          roomNumber={selectedLocation.name}
          building={selectedLocation.description || ''}
        />
      )}

      {user?.role === 'admin' && (
        <AddLocationDialog
          open={addLocationDialogOpen}
          onOpenChange={setAddLocationDialogOpen}
          coordinates={clickedCoordinates}
        />
      )}
    </div>
  );
}