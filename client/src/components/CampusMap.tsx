
import { useEffect, useRef, useImperativeHandle, forwardRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxGeocoder from '@mapbox/mapbox-gl-geocoder';
import { MapPin, Building2, Store } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import type { InsertLocation } from '@shared/schema';

// Get token from environment variable
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

if (!MAPBOX_TOKEN) {
  console.error('VITE_MAPBOX_TOKEN is not set in environment variables');
}

mapboxgl.accessToken = MAPBOX_TOKEN || '';

export interface MapLocation {
  id: string;
  name: string;
  type: 'building' | 'room' | 'business';
  coordinates: [number, number];
  status?: 'free' | 'occupied' | 'unknown';
  description?: string;
  details?: string;
}

export interface CampusMapHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  centerOnUser: () => void;
  switchLayer: () => void;
  getDirections: (from: [number, number], to: [number, number]) => void;
  clearDirections: () => void;
  addLocationByClick: (callback: (coordinates: [number, number]) => void) => void;
  dropPin: (coordinates: [number, number]) => void;
}

export interface RouteStep {
  instruction: string;
  distance: number;
  duration: number;
  maneuver: {
    type: string;
    modifier?: string;
  };
}

export interface RouteData {
  distance: number;
  duration: number;
  geometry: any;
  steps: RouteStep[];
}

interface CampusMapProps {
  locations: MapLocation[];
  center: [number, number];
  zoom?: number;
  userLocation?: [number, number];
  onLocationUpdate?: (location: [number, number]) => void;
  onLocationClick?: (location: MapLocation) => void;
  adminMode?: boolean;
  onMapClick?: (coordinates: [number, number]) => void;
  onPinClick?: (coordinates: [number, number]) => void;
}

type MapStyle = 'streets' | 'satellite' | 'outdoors';

const MAP_STYLES: Record<MapStyle, string> = {
  streets: 'mapbox://styles/mapbox/streets-v12',
  satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
  outdoors: 'mapbox://styles/mapbox/outdoors-v12',
};

export const CampusMap = forwardRef<CampusMapHandle, CampusMapProps>(
  ({ locations, center, zoom = 20, userLocation, onLocationUpdate, onLocationClick, adminMode = false, onMapClick, onPinClick }, ref) => {
    const mapContainer = useRef<HTMLDivElement>(null);
    const map = useRef<mapboxgl.Map | null>(null);
    const userMarker = useRef<mapboxgl.Marker | null>(null);
    const tempMarker = useRef<mapboxgl.Marker | null>(null);
    const pinMarkerRef = useRef<mapboxgl.Marker | null>(null);
    const [currentStyle, setCurrentStyle] = useState<MapStyle>('streets');
    const markersRef = useRef<mapboxgl.Marker[]>([]);
    const directionsLayerId = 'directions-route';
    const clickCallbackRef = useRef<((coordinates: [number, number]) => void) | null>(null);
    const [isPinPickerActive, setIsPinPickerActive] = useState(false);
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const { toast } = useToast();

    // Mouse move handler for pin picker
    useEffect(() => {
      const handleMouseMove = (e: MouseEvent) => {
        setMousePos({ x: e.clientX, y: e.clientY });
      };
      window.addEventListener('mousemove', handleMouseMove);
      return () => window.removeEventListener('mousemove', handleMouseMove);
    }, []);

    // Mutation for updating location coordinates when marker is dragged
    const updateLocationMutation = useMutation({
      mutationFn: async ({ 
        id, 
        data 
      }: { 
        id: string; 
        data: Partial<InsertLocation>;
      }) => {
        return await apiRequest('PATCH', `/api/locations/${id}`, data);
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['/api/locations'] });
        toast({
          title: 'Success',
          description: 'Location updated successfully',
        });
      },
      onError: (error: any, variables: any) => {
        console.error('Error updating location:', error);
        
        // Rollback marker to original position on error
        const { marker, originalCoords } = variables;
        if (marker && originalCoords) {
          marker.setLngLat(originalCoords);
        }
        
        toast({
          title: 'Error',
          description: error.message || 'Failed to update location',
          variant: 'destructive',
        });
      },
    });

    // Initialize map and start location tracking loop
    useEffect(() => {
      if (!mapContainer.current || map.current) return;

      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: MAP_STYLES[currentStyle],
        center: [center[1], center[0]], // Mapbox uses [lng, lat]
        zoom: zoom,
        attributionControl: true,
        maxZoom: 24, // Up to 24 for 1-meter accuracy
        minZoom: 2,
        antialias: true, // Smoother rendering
        fadeDuration: 300, // Smooth transitions
        pitch: 0, // Keep map flat
        bearing: 0, // Keep map facing north
      });

      // Long press detection variables
      let pressTimer: ReturnType<typeof setTimeout>;
      const longPressDuration = 500; // ms

        const handleLongPress = (lngLat: mapboxgl.LngLat) => {
          const coordinates: [number, number] = [lngLat.lat, lngLat.lng];
          
          // Add a temporary marker at the long-pressed location
          if (tempMarker.current) {
            tempMarker.current.remove();
          }

          const el = document.createElement('div');
          el.className = 'temp-location-marker';
          el.style.width = '32px';
          el.style.height = '32px';
          el.style.borderRadius = '50%';
          el.style.backgroundColor = '#ef4444'; // Red for visibility
          el.style.border = '3px solid white';
          el.style.boxShadow = '0 3px 8px rgba(0,0,0,0.35)';
          el.style.display = 'flex';
          el.style.alignItems = 'center';
          el.style.justifyContent = 'center';
          el.style.cursor = 'pointer';
          el.style.zIndex = '100'; // Ensure it's on top
          
          const pin = document.createElement('div');
          pin.style.pointerEvents = 'none'; // Ensure clicks go to parent 'el'
          pin.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-map-pin"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
          el.appendChild(pin);

          tempMarker.current = new mapboxgl.Marker({ 
            element: el,
            clickTolerance: 10
          })
            .setLngLat([lngLat.lng, lngLat.lat])
            .addTo(map.current!);

          // Add click listener to the pin itself
          el.addEventListener('click', (e) => {
            console.log('Pin clicked at', coordinates);
            e.preventDefault();
            e.stopPropagation();
            if (onPinClick) {
              onPinClick(coordinates);
            }
          });
        };

      map.current.on('mousedown', (e) => {
        pressTimer = setTimeout(() => handleLongPress(e.lngLat), longPressDuration);
      });

      map.current.on('mouseup', () => {
        clearTimeout(pressTimer);
      });

      map.current.on('touchstart', (e) => {
        if (e.points.length === 1) {
          pressTimer = setTimeout(() => handleLongPress(e.lngLat), longPressDuration);
        }
      });

      map.current.on('touchend', () => {
        clearTimeout(pressTimer);
      });

      map.current.on('mousemove', () => {
        clearTimeout(pressTimer);
      });

      map.current.on('touchmove', () => {
        clearTimeout(pressTimer);
      });

      // Handle map clicks for admin mode
      map.current.on('click', (e) => {
        const coordinates: [number, number] = [e.lngLat.lat, e.lngLat.lng];
        
        if (clickCallbackRef.current) {
          // Add a temporary marker at the clicked location
          if (tempMarker.current) {
            tempMarker.current.remove();
          }

          const el = document.createElement('div');
          el.className = 'temp-location-marker';
          el.style.width = '32px';
          el.style.height = '32px';
          el.style.borderRadius = '50%';
          el.style.backgroundColor = '#ef4444'; // Red for visibility
          el.style.border = '3px solid white';
          el.style.boxShadow = '0 3px 8px rgba(0,0,0,0.35)';
          el.style.display = 'flex';
          el.style.alignItems = 'center';
          el.style.justifyContent = 'center';
          
          const pin = document.createElement('div');
          pin.style.pointerEvents = 'none'; // Ensure clicks go to parent 'el'
          pin.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-map-pin"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
          el.appendChild(pin);

          tempMarker.current = new mapboxgl.Marker({ 
            element: el,
            clickTolerance: 10
          })
            .setLngLat([e.lngLat.lng, e.lngLat.lat])
            .addTo(map.current!);

          // Add click listener to the pin itself
          el.addEventListener('click', (e_pin) => {
            console.log('Pin clicked (click) at', coordinates);
            e_pin.preventDefault();
            e_pin.stopPropagation();
            if (onPinClick) {
              onPinClick(coordinates);
            }
          });
        } else if (onMapClick) {
          onMapClick(coordinates);
        }
      });

      // Tracking loop - update every 1 second for live location
      const updateLocation = () => {
        if (!navigator.geolocation) return;
        
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            const newCoords: [number, number] = [latitude, longitude];
            // Call the callback if provided to update the parent state
            if (onLocationUpdate) {
              onLocationUpdate(newCoords);
            }
          },
          (error) => {
            // Silently handle errors during live tracking
            console.debug('Location update error:', error);
          },
          { 
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0
          }
        );
      };

      // Update location more frequently for live tracking (every 1 second)
      const locationInterval = setInterval(updateLocation, 1000);

      // Trigger a resize after a short delay to ensure map renders correctly in containers
      const timer = setTimeout(() => {
        map.current?.resize();
      }, 100);

      return () => {
        clearInterval(locationInterval);
        clearTimeout(timer);
        map.current?.remove();
        map.current = null;
      };
    }, []);

    // Handle center updates
    useEffect(() => {
      if (map.current && center) {
        map.current.flyTo({
          center: [center[1], center[0]],
          essential: true
        });
      }
    }, [center]);

    // Update map style
    useEffect(() => {
      if (map.current) {
        map.current.setStyle(MAP_STYLES[currentStyle]);
      }
    }, [currentStyle]);

    // Update user location
    useEffect(() => {
      if (!map.current || !userLocation) return;

      if (userMarker.current) {
        userMarker.current.setLngLat([userLocation[1], userLocation[0]]);
      } else {
        const el = document.createElement('div');
        el.className = 'user-location-marker';
        el.style.width = '20px';
        el.style.height = '20px';
        el.style.borderRadius = '50%';
        el.style.backgroundColor = '#4285F4';
        el.style.border = '3px solid white';
        el.style.boxShadow = '0 0 0 2px rgba(66, 133, 244, 0.4)';
        el.style.position = 'relative';

        // Add pulse animation
        const pulse = document.createElement('div');
        pulse.style.position = 'absolute';
        pulse.style.top = '-3px';
        pulse.style.left = '-3px';
        pulse.style.width = '20px';
        pulse.style.height = '20px';
        pulse.style.borderRadius = '50%';
        pulse.style.backgroundColor = '#4285F4';
        pulse.style.opacity = '0.4';
        pulse.style.animation = 'location-pulse 2s infinite';
        el.appendChild(pulse);

        userMarker.current = new mapboxgl.Marker({ element: el })
          .setLngLat([userLocation[1], userLocation[0]])
          .addTo(map.current);
      }
    }, [userLocation]);

    // Update location markers
    useEffect(() => {
      if (!map.current) return;

      // Remove existing markers
      markersRef.current.forEach(marker => marker.remove());
      markersRef.current = [];

      // Add new markers
      locations.forEach(location => {
        const el = document.createElement('div');
        el.className = 'location-marker';
        
        let color = '#10b981'; // free
        if (location.status === 'occupied') color = '#ef4444';
        if (location.status === 'unknown') color = '#9ca3af';
        if (location.type === 'business') color = '#a855f7';

        el.style.width = '32px';
        el.style.height = '32px';
        el.style.borderRadius = '50%';
        el.style.backgroundColor = color;
        el.style.border = '3px solid white';
        el.style.boxShadow = '0 3px 8px rgba(0,0,0,0.35)';
        el.style.cursor = adminMode ? 'move' : 'pointer';
        el.style.display = 'flex';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';
        el.style.transition = 'transform 0.2s ease, box-shadow 0.2s ease';

        // Add hover effect (shadow only - no scaling to keep marker in place for clicking)
        el.addEventListener('mouseenter', () => {
          el.style.boxShadow = '0 4px 12px rgba(0,0,0,0.45)';
        });
        el.addEventListener('mouseleave', () => {
          el.style.boxShadow = '0 3px 8px rgba(0,0,0,0.35)';
        });

        const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
          <div style="padding: 8px;">
            <h3 style="font-weight: 600; font-size: 14px; margin-bottom: 4px;">${location.name}</h3>
            ${location.description ? `<p style="font-size: 12px; color: #666; margin-bottom: 8px;">${location.description}</p>` : ''}
            ${location.status ? `
              <span style="font-size: 11px; padding: 4px 8px; border-radius: 12px; background-color: ${
                location.status === 'free' ? '#dcfce7' : location.status === 'occupied' ? '#fee2e2' : '#f3f4f6'
              }; color: ${
                location.status === 'free' ? '#166534' : location.status === 'occupied' ? '#991b1b' : '#4b5563'
              };">
                ${location.status === 'free' ? 'Free' : location.status === 'occupied' ? 'In Use' : 'Unknown'}
              </span>
            ` : ''}
          </div>
        `);

        const marker = new mapboxgl.Marker({ 
          element: el,
          draggable: adminMode // Enable dragging in admin mode
        })
          .setLngLat([location.coordinates[1], location.coordinates[0]])
          .setPopup(popup)
          .addTo(map.current!);

        // Store location ID with marker for drag updates
        (marker as any)._locationId = location.id;
        (marker as any)._originalCoords = null;

        // Store original coordinates when drag starts
        marker.on('dragstart', () => {
          const lngLat = marker.getLngLat();
          (marker as any)._originalCoords = [lngLat.lng, lngLat.lat];
        });

        // Update location when drag ends
        marker.on('dragend', () => {
          if (adminMode) {
            const lngLat = marker.getLngLat();
            const locationId = (marker as any)._locationId;
            const originalCoords = (marker as any)._originalCoords;
            
            // Update location in database via API with proper typing
            updateLocationMutation.mutate({
              id: locationId,
              data: {
                latitude: lngLat.lat.toString(),
                longitude: lngLat.lng.toString(),
              }
            } as any, {
              onError: () => {
                // Rollback marker to original position on error
                if (originalCoords) {
                  marker.setLngLat(originalCoords);
                }
              }
            });
          }
        });

        el.addEventListener('click', () => {
          if (onLocationClick) {
            onLocationClick(location);
          }
        });

        markersRef.current.push(marker);
      });
    }, [locations, onLocationClick, adminMode]);

    // Expose methods via ref
    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        if (map.current) {
          map.current.zoomIn();
        }
      },
      zoomOut: () => {
        if (map.current) {
          map.current.zoomOut();
        }
      },
      centerOnUser: () => {
        if (map.current && navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              const userLat = position.coords.latitude;
              const userLng = position.coords.longitude;
              
              // Update or create user marker
              if (userMarker.current) {
                userMarker.current.setLngLat([userLng, userLat]);
              } else {
                const el = document.createElement('div');
                el.className = 'user-location-marker';
                el.style.width = '20px';
                el.style.height = '20px';
                el.style.borderRadius = '50%';
                el.style.backgroundColor = '#3b82f6';
                el.style.border = '3px solid white';
                el.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)';

                if (map.current) {
                  userMarker.current = new mapboxgl.Marker({ element: el })
                    .setLngLat([userLng, userLat])
                    .addTo(map.current);
                }
              }
              
              map.current?.flyTo({
                center: [userLng, userLat],
                zoom: 18,
                essential: true,
              });
            },
            (error) => {
              console.error('Error getting location:', error);
              let message = 'Unable to access your location';
              
              if (error.code === error.PERMISSION_DENIED) {
                message = 'Location permission denied. Please enable location access in your browser settings.';
              } else if (error.code === error.POSITION_UNAVAILABLE) {
                message = 'Location information unavailable. Please check your device settings.';
              } else if (error.code === error.TIMEOUT) {
                message = 'Location request timed out. Please try again.';
              }
              
              toast({
                title: 'Location Error',
                description: message,
                variant: 'destructive',
              });
            },
            {
              enableHighAccuracy: true, // Use GPS for 1-meter accuracy
              timeout: 5000, // Shorter timeout for faster updates
              maximumAge: 0, // Always get fresh location (no caching)
            }
          );
        }
      },
      switchLayer: () => {
        const styles: MapStyle[] = ['streets', 'satellite', 'outdoors'];
        const currentIndex = styles.indexOf(currentStyle);
        const newStyle = styles[(currentIndex + 1) % styles.length];
        setCurrentStyle(newStyle);
      },
      getDirections: async (from: [number, number], to: [number, number]): Promise<RouteData | null> => {
        if (!map.current) return null;

        return new Promise((resolve) => {
          if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
              async (position) => {
                const actualFrom: [number, number] = [
                  position.coords.latitude,
                  position.coords.longitude
                ];
                
                toast({
                  title: 'Getting Directions',
                  description: 'Calculating route from your current location...',
                });

                try {
                  const response = await fetch(
                    `https://api.mapbox.com/directions/v5/mapbox/walking/${actualFrom[1]},${actualFrom[0]};${to[1]},${to[0]}?geometries=geojson&steps=true&overview=full&annotations=distance,duration&access_token=${mapboxgl.accessToken}`
                  );
                  const data = await response.json();

          if (data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            const geometry = route.geometry;

            // Remove existing route if any
            if (map.current!.getLayer(`${directionsLayerId}-outline`)) {
              map.current!.removeLayer(`${directionsLayerId}-outline`);
            }
            if (map.current!.getLayer(directionsLayerId)) {
              map.current!.removeLayer(directionsLayerId);
            }
            if (map.current!.getLayer(`${directionsLayerId}-casing`)) {
              map.current!.removeLayer(`${directionsLayerId}-casing`);
            }
            if (map.current!.getSource(directionsLayerId)) {
              map.current!.removeSource(directionsLayerId);
            }

            // Add new route
            map.current!.addSource(directionsLayerId, {
              type: 'geojson',
              data: {
                type: 'Feature',
                properties: {
                  progress: 0
                },
                geometry: geometry,
              },
            });

            // Add a casing for that "Google Maps" glow/border effect
            map.current!.addLayer({
              id: `${directionsLayerId}-casing`,
              type: 'line',
              source: directionsLayerId,
              layout: {
                'line-join': 'round',
                'line-cap': 'round',
              },
              paint: {
                'line-color': '#1a73e8',
                'line-width': 12,
                'line-opacity': 0.2,
              },
            });

            map.current!.addLayer({
              id: `${directionsLayerId}-outline`,
              type: 'line',
              source: directionsLayerId,
              layout: {
                'line-join': 'round',
                'line-cap': 'round',
              },
              paint: {
                'line-color': '#ffffff',
                'line-width': 8,
              },
            }, directionsLayerId);

            map.current!.addLayer({
              id: directionsLayerId,
              type: 'line',
              source: directionsLayerId,
              layout: {
                'line-join': 'round',
                'line-cap': 'round',
              },
              paint: {
                'line-color': [
                  'case',
                  ['boolean', ['feature-state', 'traversed'], false],
                  '#94a3b8',
                  '#4285F4'
                ],
                'line-width': 5,
              },
            });

                    const bounds = new mapboxgl.LngLatBounds();
                    geometry.coordinates.forEach((coord: number[]) => {
                      bounds.extend(coord as [number, number]);
                    });
                    map.current!.fitBounds(bounds, { padding: 50 });
                    
                    toast({
                      title: 'Route Ready',
                      description: 'Directions calculated successfully',
                    });
                    
                    resolve({
                      distance: route.distance,
                      duration: route.duration,
                      geometry: geometry,
                      steps: route.legs[0].steps.map((s: any) => ({
                        instruction: s.maneuver.instruction,
                        distance: s.distance,
                        duration: s.duration,
                        maneuver: s.maneuver
                      }))
                    });
                  } else {
                    resolve(null);
                  }
                } catch (error) {
                  console.error('Error fetching directions:', error);
                  toast({
                    title: 'Directions Error',
                    description: 'Unable to calculate route. Please try again.',
                    variant: 'destructive',
                  });
                  resolve(null);
                }
              },
              (error) => {
                console.error('Location error for directions:', error);
                toast({
                  title: 'Location Error',
                  description: 'Unable to access your location for directions.',
                  variant: 'destructive',
                });
                resolve(null);
              },
              { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
            );
          } else {
            resolve(null);
          }
        });
      },
      clearDirections: () => {
        if (!map.current) return;
        if (map.current.getLayer(`${directionsLayerId}-outline`)) {
          map.current.removeLayer(`${directionsLayerId}-outline`);
        }
        if (map.current.getLayer(`${directionsLayerId}-casing`)) {
          map.current.removeLayer(`${directionsLayerId}-casing`);
        }
        if (map.current.getLayer(directionsLayerId)) {
          map.current.removeLayer(directionsLayerId);
        }
        if (map.current.getSource(directionsLayerId)) {
          map.current.removeSource(directionsLayerId);
        }
      },
      addLocationByClick: (callback: (coordinates: [number, number]) => void) => {
        clickCallbackRef.current = callback;
        setIsPinPickerActive(true);
      },
      dropPin: (coordinates: [number, number]) => {
        if (!map.current) return;
        // Clear existing pin if any
        if (pinMarkerRef.current) {
          pinMarkerRef.current.remove();
        }
        // Create new pin marker
        const el = document.createElement('div');
        el.className = 'pin-marker';
        el.style.width = '32px';
        el.style.height = '32px';
        el.style.borderRadius = '50% 50% 50% 0';
        el.style.transform = 'rotate(-45deg)';
        el.style.backgroundColor = '#dc2626';
        el.style.border = '3px solid white';
        el.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)';
        
        pinMarkerRef.current = new mapboxgl.Marker({ element: el })
          .setLngLat([coordinates[1], coordinates[0]])
          .addTo(map.current);
        
        // Fly to the pin location
        map.current.flyTo({
          center: [coordinates[1], coordinates[0]],
          zoom: 18,
          essential: true,
        });
      },
    }));

    return (
      <div className="relative w-full h-full">
        <div 
          ref={mapContainer} 
          className={`w-full h-full ${isPinPickerActive ? 'map-pin-cursor' : ''}`} 
        />
        {isPinPickerActive && (
          <div 
            className="pin-follower"
            style={{ 
              left: mousePos.x, 
              top: mousePos.y,
            }}
          >
            <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center border-2 border-white shadow-lg relative">
               <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[10px] border-t-red-600" />
               <div className="w-2 h-2 bg-white rounded-full" />
            </div>
          </div>
        )}
      </div>
    );
  }
);

CampusMap.displayName = 'CampusMap';
