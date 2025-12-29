import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, MapPin, Phone, MessageCircle, ChevronLeft, ChevronRight, Clock, Image as ImageIcon, Store, Maximize2, Download, X, Pause } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState, useRef, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

interface Business {
  id: string;
  name: string;
  description: string;
  extendedDescription: string;
  logo: string;
  coverImage: string;
  hours: string;
  phone: string;
  whatsapp: string;
  locationName: string;
  latitude: string;
  longitude: string;
  isOpen: boolean;
  category: string;
}

interface Product {
  id: string;
  businessId: string;
  name: string;
  description: string;
  price: number;
  offerPrice?: number;
  images: string[];
  category: string;
  subcategory: string;
  availability: string;
  pricingType: string;
  type: string;
  status: string;
}

function ProductImageSlideshow({ images, name }: { images: string[]; name: string }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [showMagnified, setShowMagnified] = useState(false);

  const prevImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const nextImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  useEffect(() => {
    if (!isPaused && images.length > 1 && !showMagnified) {
      timerRef.current = setInterval(() => nextImage(), 5000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPaused, images.length, currentIndex, showMagnified]);

  const handlePointerDown = () => {
    longPressTimerRef.current = setTimeout(() => {
      setIsPaused(true);
    }, 500);
  };

  const handlePointerUp = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }
    if (!isPaused && !showMagnified) {
      nextImage();
    } else {
      setIsPaused(false);
    }
  };

  const downloadImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    const link = document.createElement('a');
    link.href = images[currentIndex];
    link.download = `${name.replace(/\s+/g, '-').toLowerCase()}-${currentIndex + 1}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div 
      className="relative w-full h-full cursor-pointer select-none"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onContextMenu={(e) => e.preventDefault()}
    >
      <img
        src={images[currentIndex]}
        className="w-full h-full object-cover transition-opacity duration-500 [image-rendering:auto]"
        alt={`${name} - Image ${currentIndex + 1}`}
      />
      
      {isPaused && (
        <div className="absolute inset-0 bg-black/20 flex items-center justify-center pointer-events-none">
          <Pause className="h-8 w-8 text-white opacity-50" />
        </div>
      )}

      <div className="absolute bottom-2 right-2 flex gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 bg-background/20 hover:bg-background/40 backdrop-blur-sm text-foreground/60 hover:text-foreground border-none rounded-full"
          onClick={(e) => {
            e.stopPropagation();
            setShowMagnified(true);
          }}
          title="Magnify Image"
        >
          <Maximize2 className="h-3 w-3" />
        </Button>
      </div>

      {images.length > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 px-2 py-1 bg-black/10 backdrop-blur-sm rounded-full pointer-events-none">
          {images.map((_, idx) => (
            <div 
              key={idx} 
              className={`h-1 rounded-full transition-all duration-300 ${idx === currentIndex ? 'w-4 bg-white' : 'w-1 bg-white/40'}`}
            />
          ))}
        </div>
      )}

      <Dialog open={showMagnified} onOpenChange={setShowMagnified}>
        <DialogContent className="max-w-[95vw] sm:max-w-4xl p-0 overflow-hidden bg-black/95 border-none shadow-2xl rounded-2xl">
          <div className="relative aspect-square sm:aspect-video flex items-center justify-between group px-4 sm:px-12 bg-black">
            {images.length > 1 && (
              <Button
                variant="ghost"
                size="icon"
                className="h-12 w-12 bg-white/20 hover:bg-white/40 text-white rounded-full backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all duration-300 shadow-lg z-50 shrink-0"
                onClick={prevImage}
              >
                <ChevronLeft className="h-8 w-8 drop-shadow-lg" />
              </Button>
            )}

            <div className="flex-1 h-full flex items-center justify-center overflow-hidden">
              <img
                src={images[currentIndex]}
                className="max-w-full max-h-full object-contain"
                alt={`${name} - Magnified ${currentIndex + 1}`}
              />
            </div>
            
            {images.length > 1 && (
              <Button
                variant="ghost"
                size="icon"
                className="h-12 w-12 bg-white/20 hover:bg-white/40 text-white rounded-full backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all duration-300 shadow-lg z-50 shrink-0"
                onClick={nextImage}
              >
                <ChevronRight className="h-8 w-8 drop-shadow-lg" />
              </Button>
            )}
            
            <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-[60]">
              <Button
                variant="outline"
                size="sm"
                className="bg-white/20 border-white/30 text-white hover:bg-white/40 rounded-full h-10 px-6 gap-2 backdrop-blur-md font-bold shadow-lg"
                onClick={downloadImage}
              >
                <Download className="h-5 w-5" />
                Download
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="bg-background/10 border-white/20 text-white hover:bg-background/20 rounded-full h-9 w-9 backdrop-blur-md"
                onClick={() => setShowMagnified(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {images.length > 1 && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 p-2 bg-white/10 backdrop-blur-md rounded-full">
                {images.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentIndex(idx);
                    }}
                    className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentIndex ? 'w-6 bg-white' : 'w-2 bg-white/30 hover:bg-white/50'}`}
                  />
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function BusinessPage({ onBack }: { onBack: () => void }) {
  const { toast } = useToast();
  const [showCustomerView, setShowCustomerView] = useState(false);

  const { data: businesses, isLoading } = useQuery<Business[]>({
    queryKey: ["/api/my-business"],
  });

  const business = businesses?.[0];

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const businessProducts = useMemo(() => {
    if (!business) return [];
    return products.filter((p) => p.businessId === business.id && p.status === 'active');
  }, [business, products]);

  const categories = useMemo(() => {
    const cats = new Set(businessProducts.map(p => p.category).filter(Boolean));
    return Array.from(cats);
  }, [businessProducts]);

  const productsByCategory = useMemo(() => {
    const grouped: Record<string, Product[]> = {};
    businessProducts.forEach(p => {
      const cat = p.category || "General";
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(p);
    });
    return grouped;
  }, [businessProducts]);

  const parseHours = (hoursString: string) => {
    if (!hoursString || hoursString === "Closed") return [];
    return hoursString.split(" | ").map((hour) => {
      const [day, times] = hour.split(": ");
      return { day: day?.trim(), times: times?.trim() };
    });
  };

  const isCurrentlyOpen = useMemo(() => {
    if (!business?.hours) return false;
    const now = new Date();
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const currentDay = days[now.getDay()];
    const hours = business.hours.split(" | ");
    const dayHour = hours.find(h => h.startsWith(currentDay));
    if (!dayHour || dayHour.includes("Closed")) return false;
    const [, times] = dayHour.split(": ");
    if (!times) return false;
    const [startStr, endStr] = times.split("-");
    if (!startStr || !endStr) return false;
    const [startHour, startMin] = startStr.trim().split(":").map(Number);
    const [endHour, endMin] = endStr.trim().split(":").map(Number);
    const currentTime = now.getHours() * 60 + now.getMinutes();
    const startTime = startHour * 60 + startMin;
    const endTime = endHour * 60 + endMin;
    return currentTime >= startTime && currentTime < endTime;
  }, [business?.hours]);

  if (isLoading) {
    return (
      <div className="flex flex-col h-screen bg-background">
        <div className="flex items-center gap-3 px-4 py-3 border-b bg-background/95 backdrop-blur-sm">
          <Button variant="ghost" size="icon" onClick={onBack} className="rounded-lg">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold">Loading...</h1>
        </div>
        <main className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Loading business details...</p>
        </main>
      </div>
    );
  }

  if (!business) {
    return (
      <div className="flex flex-col h-screen bg-background">
        <div className="flex items-center gap-3 px-4 py-3 border-b bg-background/95 backdrop-blur-sm">
          <Button variant="ghost" size="icon" onClick={onBack} className="rounded-lg">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold">Business</h1>
        </div>
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-2">
            <p className="text-muted-foreground">No business found</p>
            <Button variant="outline" onClick={onBack} size="sm">Go Back</Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      <main className="flex-1 relative bg-background overflow-y-auto scrollbar-hide">
        {/* Cover Photo Section - Full Background */}
        <div className="sticky top-0 w-full h-[40vh] bg-gradient-to-b from-yellow-100 to-yellow-50 flex items-center justify-center overflow-hidden z-0">
          {business.coverImage ? (
            <img src={business.coverImage} className="w-full h-full object-cover" alt="Cover" />
          ) : (
            <div className="text-gray-400 text-sm font-semibold tracking-widest">COVER-PHOTO</div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-full bg-black/40 backdrop-blur-[1px] [mask-image:linear-gradient(to_top,black_60%,transparent)]"></div>
          <div className="absolute inset-x-0 bottom-0 h-full bg-gradient-to-t from-black/90 via-black/40 to-transparent"></div>
        </div>

        {/* Back Button - Overlayed on cover */}
        <div className="fixed top-4 left-4 z-50">
          <Button variant="ghost" size="icon" onClick={onBack} className="rounded-lg bg-white/60 hover:bg-white/80 backdrop-blur-md text-black border-2 border-white/50" data-testid="button-back">
            <ArrowLeft className="h-6 w-6" />
          </Button>
        </div>

        {/* Content Section - Scrolls over/below cover */}
        <div className="relative z-10 -mt-20 px-4 pb-20">
          <div className="bg-background/80 backdrop-blur-xl rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
            {/* Header / Info Section */}
            <div className="p-6 border-b border-white/5">
              <div className="flex items-start gap-4 mb-6">
                {/* Logo */}
                <div className="h-20 w-20 rounded-2xl bg-muted border-4 border-background overflow-hidden shrink-0 shadow-xl">
                  {business.logo ? (
                    <img src={business.logo} className="h-full w-full object-cover" alt="Logo" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-muted-foreground/30 uppercase text-[8px] font-bold">Logo</div>
                  )}
                </div>
                <div className="min-w-0 flex-1 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-2xl font-bold truncate leading-tight">{business.name || "Business Name"}</h2>
                    <Badge variant="outline" className={`text-[9px] h-4 px-2 font-bold uppercase tracking-wider ${
                      isCurrentlyOpen 
                        ? "border-green-600/20 text-green-600 bg-green-600/5" 
                        : "border-red-600/20 text-red-600 bg-red-600/5"
                    }`}>
                      {isCurrentlyOpen ? "Open Now" : "Closed"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    <span className="text-sm text-muted-foreground font-medium truncate">{business.locationName || "Location not set"}</span>
                  </div>
                </div>
              </div>

              <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3 mb-6">
                {business.description || "Your business description will appear here. Tell customers what you offer."}
              </p>

              <div className="flex gap-2 mb-2">
                <Button className="flex-1 h-11 rounded-xl font-bold bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20" data-testid="button-message">
                  <MessageCircle className="h-5 w-5 mr-2" />
                  Message
                </Button>
                {business.whatsapp && (
                  <Button
                    asChild
                    variant="outline"
                    size="icon"
                    className="h-11 w-11 rounded-xl bg-green-500/10 text-green-600 border-green-500/20 hover:bg-green-500/20"
                  >
                    <a href={`https://wa.me/${business.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-5 w-5" />
                    </a>
                  </Button>
                )}
                {business.phone && (
                  <Button variant="outline" size="icon" className="h-11 w-11 rounded-xl bg-blue-500/10 text-blue-600 border-blue-500/20 hover:bg-blue-500/20">
                    <Phone className="h-5 w-5" />
                  </Button>
                )}
              </div>
            </div>

            {/* Categories Navigation */}
            {categories.length > 1 && (
              <div className="sticky top-[4.5rem] z-20 bg-background/95 backdrop-blur-md border-b border-white/5 px-6 py-3 overflow-x-auto scrollbar-hide flex gap-2">
                {categories.map((cat) => (
                  <Button
                    key={cat}
                    variant="ghost"
                    size="sm"
                    className="h-8 rounded-full px-4 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap bg-muted/30 hover:bg-primary hover:text-white transition-all"
                    onClick={() => {
                      document.getElementById(`category-${cat}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                  >
                    {cat}
                  </Button>
                ))}
              </div>
            )}

            {/* Products Section */}
            <div className="p-6 space-y-8">
              {categories.length > 0 ? (
                categories.map((cat) => (
                  <div key={cat} id={`category-${cat}`} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground/60">{cat}</h3>
                      <Badge variant="secondary" className="text-[10px] font-bold">{productsByCategory[cat]?.length}</Badge>
                    </div>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {productsByCategory[cat]?.map((p) => (
                        <Card key={p.id} className="group overflow-hidden border-none bg-muted/30 hover:bg-muted/50 transition-all cursor-pointer active:scale-[0.98]">
                          <div className="aspect-square relative overflow-hidden">
                            {p.images && p.images.length > 0 ? (
                              <img src={p.images[0]} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" alt={p.name} />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-muted-foreground/20">
                                <ImageIcon className="h-8 w-8" />
                              </div>
                            )}
                            
                            {/* Availability & Type Overlays */}
                            <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
                              <Badge className={`text-[8px] font-bold uppercase ${
                                p.availability === 'out_of_stock' ? 'bg-red-500/80' : 
                                p.availability === 'limited' ? 'bg-yellow-500/80' : 'bg-green-500/80'
                              } text-white border-none backdrop-blur-sm`}>
                                {p.availability?.replace('_', ' ')}
                              </Badge>
                              <Badge className={`text-[8px] font-bold uppercase ${
                                p.type === 'service' ? 'bg-blue-500/80' : 'bg-orange-500/80'
                              } text-white border-none backdrop-blur-sm`}>
                                {p.type}
                              </Badge>
                            </div>

                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                              <Button size="sm" variant="secondary" className="w-full h-7 text-[10px] font-bold rounded-lg backdrop-blur-md bg-white/20 border-white/20 text-white hover:bg-white/30">
                                View Details
                              </Button>
                            </div>
                          </div>
                          <div className="p-3 space-y-1 relative">
                            {p.discountPercentage && (
                              <Badge className="absolute -top-10 left-2 bg-red-600 text-white border-none text-[9px] font-bold">
                                -{p.discountPercentage}% OFF
                              </Badge>
                            )}
                            <p className="text-[11px] font-bold truncate">{p.name}</p>
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[10px] text-primary font-bold">
                                {p.pricingType === 'starting_from' ? 'From ' : ''}
                                {p.pricingType === 'free' ? 'Free' : `K${p.price}`}
                              </p>
                              {p.marketingTags && p.marketingTags.length > 0 && (
                                <Badge variant="outline" className="text-[8px] h-4 px-1.5 border-primary/20 text-primary uppercase font-bold tracking-tighter">
                                  {p.marketingTags[0].replace('_', ' ')}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 flex flex-col items-center justify-center text-muted-foreground/40 gap-2 border-2 border-dashed rounded-2xl">
                  <Store className="h-8 w-8" />
                  <p className="text-xs font-bold uppercase tracking-tighter">No items listed</p>
                </div>
              )}
            </div>

            {/* Location & Hours Section */}
            <div className="p-6 bg-muted/20 space-y-6">
              <div className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground/60">Location</h3>
                <div className="flex items-center justify-between gap-3 p-4 bg-background rounded-2xl border border-primary/5 shadow-sm">
                  <div className="flex items-center gap-3 truncate">
                    <div className="p-2 bg-primary/10 rounded-xl">
                      <MapPin className="h-5 w-5 text-primary" />
                    </div>
                    <p className="text-xs font-bold uppercase truncate">
                      {business.locationName || "Location not set"}
                    </p>
                  </div>
                  {business.latitude && business.longitude && (
                    <Button variant="outline" size="sm" className="h-8 px-4 text-[10px] font-bold rounded-xl border-primary/20 hover:bg-primary/5">
                      Open Map
                    </Button>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground/60">Business Hours</h3>
                <div className="grid grid-cols-2 gap-3">
                  {parseHours(business.hours).map((h, i) => (
                    <div key={i} className="flex flex-col p-3 bg-background rounded-xl border border-primary/5 shadow-sm">
                      <span className="text-[9px] text-muted-foreground uppercase font-bold tracking-tighter mb-1">{h.day}</span>
                      <span className="text-xs font-bold">{h.times}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-6 flex justify-center border-t border-white/5">
              <div className="px-4 py-1.5 bg-muted/50 rounded-full text-[10px] font-bold uppercase tracking-wider text-green-600">
                Verified Business • Updated just now
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
