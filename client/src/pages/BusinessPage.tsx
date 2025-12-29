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

  const businessProducts = business ? products.filter((p) => p.businessId === business.id) : [];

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
      <main className="flex-1 relative bg-background">
        {/* Cover Photo Section - Full Background */}
        <div className="absolute inset-0 w-full h-full bg-gradient-to-b from-yellow-100 to-yellow-50 flex items-center justify-center overflow-hidden">
          {business.coverImage ? (
            <img src={business.coverImage} className="w-full h-full object-cover" alt="Cover" />
          ) : (
            <div className="text-gray-400 text-sm font-semibold tracking-widest">COVER-PHOTO</div>
          )}
          {/* Fade overlay - bottom aligned gradient with smooth entry */}
          <div className="absolute inset-x-0 bottom-0 h-[70%] bg-black/40 backdrop-blur-[2px] [mask-image:linear-gradient(to_top,black_80%,transparent)]"></div>
          <div className="absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-black/90 via-black/40 to-transparent"></div>
        </div>

        {/* Back Button - Overlayed on cover */}
        <div className="absolute top-4 left-4 z-20">
          <Button variant="ghost" size="icon" onClick={onBack} className="rounded-lg bg-white/60 hover:bg-white/80 backdrop-blur-md text-black border-2 border-white/50" data-testid="button-back">
            <ArrowLeft className="h-6 w-6" />
          </Button>
        </div>

        {/* Business Info Section - Overlayed */}
        <div className="relative z-10 px-4 pt-6 pb-2">
          <div className="flex items-start gap-4 mb-4 pl-4 pr-4">
            {/* Logo */}
            <div className="h-20 w-20 rounded-2xl bg-muted border-4 border-background overflow-hidden shrink-0 shadow-xl">
              {business.logo ? (
                <img src={business.logo} className="h-full w-full object-cover" alt="Logo" />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-muted-foreground/30 uppercase text-[8px] font-bold">Logo</div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-2xl font-bold truncate leading-tight text-white">{business.name || "Business Name"}</h2>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <Badge variant="outline" className={`text-[10px] h-5 px-2 font-bold uppercase tracking-wider backdrop-blur-md ${
                    isCurrentlyOpen 
                      ? "border-green-400/30 text-green-400 bg-green-500/20" 
                      : "border-red-400/30 text-red-400 bg-red-500/20"
                  }`}>
                    {isCurrentlyOpen ? "Open Now" : "Closed"}
                  </Badge>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <MapPin className="h-3.5 w-3.5 text-yellow-400" />
                <span className="text-sm text-white/90 font-medium truncate">{business.locationName || "Location not set"}</span>
              </div>
            </div>
          </div>

        {/* Business Info Section - Overlayed */}
        <div className="relative z-10 px-4 pt-6 pb-2">
          <div className="flex items-start gap-4 mb-4 pl-4 pr-4">
            {/* Logo */}
            <div className="h-20 w-20 rounded-2xl bg-muted border-4 border-background overflow-hidden shrink-0 shadow-xl">
              {business.logo ? (
                <img src={business.logo} className="h-full w-full object-cover" alt="Logo" />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-muted-foreground/30 uppercase text-[8px] font-bold">Logo</div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-2xl font-bold truncate leading-tight text-white">{business.name || "Business Name"}</h2>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <Badge variant="outline" className={`text-[9px] h-4 px-2 font-bold uppercase tracking-wider backdrop-blur-md ${
                    isCurrentlyOpen 
                      ? "border-green-400/30 text-green-400 bg-green-500/20" 
                      : "border-red-400/30 text-red-400 bg-red-500/20"
                  }`}>
                    {isCurrentlyOpen ? "Open Now" : "Closed"}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-3 text-[10px] font-bold rounded-lg flex items-center gap-2 whitespace-nowrap border-blue-600 dark:border-blue-400 bg-blue-600 dark:bg-blue-500 text-white dark:text-blue-100"
                    data-testid="button-see-business-page"
                  >
                    <Store className="h-4 w-4" />
                    See My Page
                  </Button>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <MapPin className="h-3.5 w-3.5 text-yellow-400" />
                <span className="text-sm text-white/90 font-medium truncate">{business.locationName || "Location not set"}</span>
              </div>
            </div>
          </div>

          <div className="px-6 space-y-6">
            <div className="space-y-2">
              <p className="text-sm text-white/80 leading-relaxed line-clamp-3">
                {business.description || "Your business description will appear here. Tell customers what you offer."}
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase text-white/60 tracking-widest">
                  Featured Products
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {businessProducts.length > 0 ? (
                  businessProducts.slice(0, 2).map((p) => (
                    <div
                      key={p.id}
                      className="relative h-24 bg-white/10 backdrop-blur-md rounded-xl border border-white/10 hover:bg-white/20 transition-all cursor-pointer overflow-hidden active:scale-[0.98]"
                    >
                      {p.images && p.images.length > 0 ? (
                        <div className="relative w-full h-full">
                          <img src={p.images[0]} className="w-full h-full object-cover" alt={p.name} />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-2">
                            <p className="text-[11px] font-bold text-white truncate">{p.name}</p>
                            <p className="text-[10px] text-green-400 font-bold">K{p.price}</p>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-full p-3 flex flex-col justify-center">
                          <p className="text-[11px] font-bold text-white truncate mb-1">{p.name}</p>
                          <p className="text-[10px] text-green-400 font-bold">K{p.price}</p>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="col-span-2 h-20 bg-white/5 rounded-xl border border-white/10 flex items-center justify-center">
                    <p className="text-xs text-white/40 italic">No products yet</p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-[10px] font-bold uppercase text-white/60 tracking-widest">
                Location
              </p>
              <div className="flex items-center justify-between gap-3 p-3 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
                <div className="flex items-center gap-2 truncate">
                  <MapPin className="h-4 w-4 text-green-400 shrink-0" />
                  <p className="text-xs font-bold text-white uppercase truncate">
                    {business.locationName || business.locationName || "Location not set"}
                  </p>
                </div>
                {business.latitude && business.longitude && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-7 px-3 text-[10px] font-bold rounded-lg border-green-500/20 text-green-400 hover:bg-green-500/10 backdrop-blur-md shrink-0"
                  >
                    See on Map
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-[10px] font-bold uppercase text-white/60 tracking-widest">
                Business Hours
              </p>
              <div className="p-4 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
                <div className="grid grid-cols-3 gap-x-4 gap-y-2 text-white/90">
                  {parseHours(business.hours).map((h, i) => (
                    <div key={i} className="flex flex-col text-[10px]">
                      <span className="text-white/50 uppercase font-bold tracking-tighter">{h.day}</span>
                      <span className="font-bold">{h.times}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex items-center justify-between flex-wrap gap-3">
              <div className="flex gap-2">
                <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl bg-white/5 border-white/10 text-white hover:bg-white/10 backdrop-blur-md">
                  <MapPin className="h-4 w-4" />
                </Button>
                {business.whatsapp && (
                  <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 rounded-xl bg-green-500/10 text-green-400 hover:bg-green-500/20 border border-green-500/30"
                  >
                    <a
                      href={`https://wa.me/${business.whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="WhatsApp"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </a>
                  </Button>
                )}
                {business.phone && (
                  <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl bg-blue-500/10 border-blue-500/30 text-blue-400 hover:bg-blue-500/20 backdrop-blur-md">
                    <Phone className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <div className="px-3 py-1 bg-white/5 backdrop-blur-sm rounded-full text-[9px] font-bold uppercase tracking-wider text-green-400 border border-green-400/20">
                Updated just now
              </div>
            </div>
          </div>
        </div>
        </div>

        {/* COMMENTED OUT - THREE COLUMN LAYOUT (REUSE LATER) */}
        {/* 
        <div className="w-full max-w-7xl mx-auto p-4 lg:p-8">
          <div className="space-y-6 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
              // Column 1: Business Card
              <div className="space-y-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 px-2">
                  Business Card
                </p>
                <Card className="overflow-hidden shadow-lg border-none ring-1 ring-black/5 bg-background transition-all duration-500 rounded-2xl">
                  <div className="relative aspect-[4/3] bg-muted/30 flex items-center justify-center group overflow-hidden">
                    {business.coverImage ? (
                      <img src={business.coverImage} className="w-full h-full object-cover" alt="Cover" />
                    ) : (
                      <ImageIcon className="h-12 w-12 text-muted-foreground/20" />
                    )}
                  </div>
                  
                  <div className="p-6 space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-xl bg-muted border border-primary/5 overflow-hidden shrink-0 shadow-sm">
                        {business.logo ? <img src={business.logo} className="h-full w-full object-cover" alt="Logo" /> : <div className="h-full w-full flex items-center justify-center text-[8px] font-bold">Logo</div>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-lg font-bold truncate">{business.name}</h2>
                          <Badge variant="outline" className={`text-[9px] h-4 ${isCurrentlyOpen ? "bg-green-500/10 text-green-600 border-green-500/20" : "bg-red-500/10 text-red-600 border-red-500/20"}`}>
                            {isCurrentlyOpen ? "Open" : "Closed"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{business.category}</p>
                      </div>
                    </div>

                    <Button className="w-full h-9 rounded-xl font-bold text-xs gap-2" size="sm">
                      <Store className="h-3 w-3" />
                      See My Page
                    </Button>

                    <div className="pt-4 border-t space-y-3">
                      <p className="text-xs text-muted-foreground italic leading-tight">
                        {business.description || "We are the best"}
                      </p>
                      
                      <div className="space-y-2">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Featured Products</p>
                        <div className="grid grid-cols-2 gap-2">
                          {businessProducts.slice(0, 2).map((p) => (
                            <div key={p.id} className="relative aspect-video rounded-lg overflow-hidden border border-primary/5 group">
                              <img src={p.images[0]} className="w-full h-full object-cover group-hover:scale-105 transition-transform" alt={p.name} />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-1.5">
                                <p className="text-[9px] font-bold text-white truncate">{p.name}</p>
                                <p className="text-[8px] font-bold text-green-400">K{p.price}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2 pt-2">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Business Hours</p>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
                          {parseHours(business.hours).map((h, i) => (
                            <div key={i} className="flex justify-between text-muted-foreground">
                              <span>{h.day}</span>
                              <span className="text-foreground">{h.times}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-4 border-t">
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-full"><MapPin className="h-3.5 w-3.5" /></Button>
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-full"><MessageCircle className="h-3.5 w-3.5" /></Button>
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-full"><Phone className="h-3.5 w-3.5" /></Button>
                      <span className="ml-auto text-[8px] font-bold text-muted-foreground/40 uppercase">Updated Just Now</span>
                    </div>
                  </div>
                </Card>
              </div>

              // Column 2: Product Details
              <div className="space-y-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 px-2">
                  {businessProducts[0]?.category || "Category"}
                </p>
                <Card className="overflow-hidden shadow-lg border-none ring-1 ring-black/5 bg-background rounded-2xl">
                  <div className="relative aspect-square overflow-hidden">
                    {businessProducts[0]?.images?.length > 0 ? (
                      <ProductImageSlideshow images={businessProducts[0].images} name={businessProducts[0].name} />
                    ) : (
                      <div className="w-full h-full bg-muted flex items-center justify-center">
                        <ImageIcon className="h-12 w-12 text-muted-foreground/20" />
                      </div>
                    )}
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="space-y-2">
                      <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/60">Additional Images</p>
                      <div className="flex gap-2">
                        {businessProducts[0]?.images?.slice(1, 5).map((img, i) => (
                          <div key={i} className="h-10 w-10 rounded-lg overflow-hidden border border-primary/5">
                            <img src={img} className="w-full h-full object-cover" alt="" />
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="pt-2">
                      <div className="flex items-center gap-1 text-[8px] font-bold text-muted-foreground/40 uppercase tracking-widest mb-1">
                        <span>{businessProducts[0]?.category}</span>
                        <span>›</span>
                        <span>{businessProducts[0]?.subcategory}</span>
                      </div>
                      <h3 className="text-xl font-bold">{businessProducts[0]?.name || "Product Name"}</h3>
                      <div className="flex gap-1.5 mt-2 flex-wrap">
                        <Badge variant="secondary" className="text-[8px] h-4 bg-blue-500/10 text-blue-600 border-blue-500/20">NEW</Badge>
                        <Badge variant="secondary" className="text-[8px] h-4 bg-green-500/10 text-green-600 border-green-500/20">BEST VALUE</Badge>
                      </div>
                      <p className="text-lg font-bold text-primary mt-3">K{businessProducts[0]?.price}</p>
                      <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                        {businessProducts[0]?.description || "No description available."}
                      </p>
                    </div>

                    <div className="pt-6 border-t flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-[9px] font-bold text-muted-foreground/40 uppercase">Stock</p>
                        <p className="text-[9px] font-bold text-green-600">In Stock</p>
                      </div>
                      <div className="text-right space-y-1">
                        <p className="text-[9px] font-bold text-muted-foreground/40 uppercase">Sold By</p>
                        <p className="text-[9px] font-bold">{business.name}</p>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>

              // Column 3: Product Showcase
              <div className="space-y-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 px-2 flex justify-between items-center">
                  <span>Product Showcase</span>
                  <div className="flex gap-1 h-2">
                    <div className="w-2 bg-primary rounded-full" />
                    <div className="w-1.5 bg-muted rounded-full" />
                  </div>
                </p>
                <Card className="overflow-hidden shadow-lg border-none ring-1 ring-black/5 bg-background rounded-2xl p-6 space-y-4">
                  <div className="grid grid-cols-2 grid-rows-2 gap-2 aspect-square">
                    <div className="row-span-2 rounded-xl overflow-hidden">
                      <img src={businessProducts[1]?.images[0] || businessProducts[0]?.images[0]} className="w-full h-full object-cover" alt="" />
                    </div>
                    <div className="rounded-xl overflow-hidden">
                      <img src={businessProducts[1]?.images[1] || businessProducts[0]?.images[0]} className="w-full h-full object-cover" alt="" />
                    </div>
                    <div className="rounded-xl overflow-hidden">
                      <img src={businessProducts[1]?.images[2] || businessProducts[0]?.images[1]} className="w-full h-full object-cover" alt="" />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/40">Additional Images</p>
                      <div className="flex gap-2">
                        {businessProducts[1]?.images?.slice(1, 4).map((img, i) => (
                          <div key={i} className="h-10 w-10 rounded-lg overflow-hidden border border-primary/5">
                            <img src={img} className="w-full h-full object-cover" alt="" />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2">
                      <div className="flex items-center gap-1 text-[8px] font-bold text-muted-foreground/40 uppercase tracking-widest mb-1">
                        <span>{businessProducts[1]?.category || businessProducts[0]?.category}</span>
                        <span>›</span>
                        <span>{businessProducts[1]?.subcategory || businessProducts[0]?.subcategory}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-xl font-bold">{businessProducts[1]?.name || businessProducts[0]?.name}</h3>
                        <Badge variant="secondary" className="text-[8px] h-4 uppercase font-bold">Product</Badge>
                      </div>
                      <p className="text-lg font-bold text-primary mt-1">From K{businessProducts[1]?.price || businessProducts[0]?.price}</p>
                      <p className="text-xs text-muted-foreground mt-2 italic">
                        {businessProducts[1]?.description?.slice(0, 50) || businessProducts[0]?.description?.slice(0, 50)}
                      </p>
                    </div>

                    <div className="pt-6 border-t flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-[9px] font-bold text-muted-foreground/40 uppercase">Stock</p>
                        <p className="text-[9px] font-bold text-green-600">In Stock</p>
                      </div>
                      <div className="text-right space-y-1">
                        <p className="text-[9px] font-bold text-muted-foreground/40 uppercase">Sold By</p>
                        <p className="text-[9px] font-bold">{business.name}</p>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </div>
        */}
      </main>
    </div>
  );
}
