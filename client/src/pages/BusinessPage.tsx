import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, MapPin, Phone, MessageCircle, ChevronLeft, ChevronRight, Clock, Image as ImageIcon, Store, Maximize2, Download, X, Pause } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState, useRef, useEffect, useMemo } from "react";
import { CampusMap, type CampusMapHandle } from "@/components/CampusMap";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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

function ProductCardImageMiniSlideshow({ images, name, price }: { images: string[]; name: string; price: string }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (images.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [images.length]);

  return (
    <div className="w-full h-full relative overflow-hidden rounded-lg group">
      <img
        src={images[currentIndex]}
        className="w-full h-full object-cover transition-opacity duration-500 group-hover:scale-105 transition-transform duration-500 [image-rendering:auto]"
        alt="Product Preview"
        loading="eager"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-2">
        <p className="text-[10px] font-bold text-white truncate leading-tight">
          {name || "Product Name"}
        </p>
        <p className="text-[9px] text-green-400 font-bold">
          {price ? `K${price}` : "Free/Ask"}
        </p>
      </div>
      {images.length > 1 && (
        <div className="absolute top-1 left-1/2 -translate-x-1/2 flex gap-0.5">
          {images.map((_, idx) => (
            <div
              key={idx}
              className={`h-0.5 rounded-full transition-all duration-300 ${
                idx === currentIndex ? "w-2 bg-white" : "w-1 bg-white/40"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ProductCard({ product }: { product: Product }) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const images = product.images && product.images.length > 0 ? product.images : ["/placeholder.png"];

  const goToPreviousImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const goToNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const displayPrice = product.offerPrice ? product.offerPrice : product.price;
  const hasDiscount = product.offerPrice && product.offerPrice < product.price;

  return (
    <Card className="overflow-hidden shadow-[0_4px_16px_-2px_rgba(0,0,0,0.08)] hover:shadow-[0_16px_32px_-4px_rgba(0,0,0,0.12)] ring-1 ring-black/5 transition-all duration-300 bg-background" data-testid={`card-product-${product.id}`}>
      {/* Image Carousel */}
      <div className="relative h-48 bg-muted overflow-hidden group">
        <img
          src={images[currentImageIndex]}
          alt={product.name}
          className="w-full h-full object-cover"
        />
        {images.length > 1 && (
          <>
            <button
              onClick={goToPreviousImage}
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              data-testid="button-prev-image"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={goToNextImage}
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              data-testid="button-next-image"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs bg-black/50 text-white px-2 py-1 rounded-full">
              {currentImageIndex + 1} / {images.length}
            </div>
          </>
        )}
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <div className="space-y-1">
          <h3 className="font-semibold text-sm line-clamp-1" data-testid={`text-product-name-${product.id}`}>{product.name}</h3>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-xs" data-testid={`badge-category-${product.id}`}>
              {product.category}
            </Badge>
            {product.subcategory && (
              <Badge variant="secondary" className="text-xs" data-testid={`badge-subcategory-${product.id}`}>
                {product.subcategory}
              </Badge>
            )}
          </div>
        </div>

        <p className="text-xs text-muted-foreground line-clamp-2">{product.description}</p>

        <div className="flex items-center justify-between pt-2">
          <div className="space-y-1">
            {hasDiscount && (
              <div className="text-xs text-muted-foreground line-through">{product.price}</div>
            )}
            <div className="text-lg font-bold text-primary" data-testid={`text-price-${product.id}`}>
              ZMW {displayPrice.toFixed(2)}
            </div>
          </div>
          <Badge 
            variant={product.availability === "in_stock" ? "default" : "secondary"} 
            className="text-xs"
            data-testid={`badge-availability-${product.id}`}
          >
            {product.availability === "in_stock" ? "In Stock" : product.availability === "limited" ? "Limited" : "Out"}
          </Badge>
        </div>

        {product.pricingType !== "fixed" && (
          <div className="text-xs text-muted-foreground italic pt-1">
            {product.pricingType === "starting_from" ? "Starting from" : "Price negotiable"}
          </div>
        )}
      </div>
    </Card>
  );
}

export default function BusinessPage({ onBack }: { onBack: () => void }) {
  const { toast } = useToast();
  const mapRef = useRef<CampusMapHandle>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([-12.8227, 28.2325]);
  const [previewCardType, setPreviewCardType] = useState<'business' | string>('business');
  const [showCustomerView, setShowCustomerView] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [showAllProducts, setShowAllProducts] = useState(false);

  // Fetch business data
  const { data: businesses, isLoading } = useQuery<Business[]>({
    queryKey: ["/api/my-business"],
  });

  const business = businesses?.[0];

  // Fetch products
  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  // Filter products by current business
  const businessProducts = business ? products.filter((p) => p.businessId === business.id) : [];

  // Parse hours
  const parseHours = (hoursString: string) => {
    if (!hoursString || hoursString === "Closed") return [];
    return hoursString.split(" | ").map((hour) => {
      const [day, times] = hour.split(": ");
      return { day: day?.trim(), times: times?.trim() };
    });
  };

  // Check if business is currently open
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

  useEffect(() => {
    if (business?.latitude && business?.longitude) {
      setMapCenter([parseFloat(business.latitude), parseFloat(business.longitude)]);
    }
  }, [business?.latitude, business?.longitude]);

  if (isLoading) {
    return (
      <div className="flex flex-col h-screen bg-background">
        <div className="flex items-center gap-3 px-4 py-3 border-b bg-background/95 backdrop-blur-sm">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="rounded-lg"
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-lg font-semibold">Loading...</h1>
          </div>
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
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="rounded-lg"
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-lg font-semibold">Business</h1>
          </div>
        </div>
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-2">
            <p className="text-muted-foreground">No business found</p>
            <Button variant="outline" onClick={onBack} size="sm">
              Go Back
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b bg-background/95 backdrop-blur-sm sticky top-0 z-20">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="rounded-lg"
          data-testid="button-back"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-business-name">{business.name}</h1>
          <p className="text-xs text-muted-foreground">Business Details</p>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="w-full h-full p-4 lg:p-8 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
                Live Preview
              </p>
              <div className="flex gap-1">
                <div className="h-1.5 w-1.5 rounded-full bg-green-500"></div>
                <div className="h-1.5 w-1.5 rounded-full bg-muted"></div>
                <div className="h-1.5 w-1.5 rounded-full bg-muted"></div>
              </div>
            </div>

            <div className="flex items-center gap-2 p-1 bg-muted/30 rounded-xl border border-primary/5 w-fit">
              <Button
                variant="ghost"
                size="sm"
                className={`h-8 px-4 text-[10px] font-bold rounded-lg transition-all ${
                  !showCustomerView 
                    ? "bg-background shadow-sm text-foreground" 
                    : "text-muted-foreground hover:bg-muted/50"
                }`}
                onClick={() => setShowCustomerView(false)}
              >
                Builder
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className={`h-8 px-4 text-[10px] font-bold rounded-lg transition-all ${
                  showCustomerView 
                    ? "bg-background shadow-sm text-foreground" 
                    : "text-muted-foreground hover:bg-muted/50"
                }`}
                onClick={() => setShowCustomerView(true)}
              >Preview as Customer</Button>
            </div>
          </div>

          {/* Side-by-Side Layout */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 overflow-hidden">
            {/* Left Column - Products & Services */}
            <div className="flex flex-col gap-4 overflow-y-auto pr-2">
              <div className="space-y-3">
                <div className="flex items-center justify-between sticky top-0 bg-background/80 backdrop-blur-sm py-2 z-10">
                  <p className="text-[10px] font-bold uppercase text-muted-foreground/60 tracking-widest">
                    Products & Services
                  </p>
                  {businessProducts.length > 3 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-5 px-2 text-[9px] font-bold uppercase tracking-wider text-purple-600 hover:bg-purple-600/10"
                      onClick={() => setShowAllProducts(!showAllProducts)}
                    >
                      {showAllProducts ? 'Featured' : 'View All'}
                    </Button>
                  )}
                </div>

                <div className="grid gap-3 grid-cols-1">
                  {businessProducts.length > 0 ? (
                    (() => {
                      const visibleProducts = showAllProducts 
                        ? businessProducts 
                        : businessProducts.slice(0, 3);
                      return visibleProducts.map((p: any) => (
                        <div
                          key={p.id}
                          className="relative h-32 bg-muted/30 rounded-xl border border-primary/5 hover:ring-2 hover:ring-purple-600/50 transition-all cursor-pointer overflow-hidden group"
                          onClick={() => setPreviewCardType(p.id)}
                          data-testid={`card-product-${p.id}`}
                        >
                          {p.images && p.images.length > 0 ? (
                            <>
                              <img
                                src={p.images[0]}
                                className="w-full h-full object-cover [image-rendering:auto]"
                                alt={p.name}
                                loading="eager"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex flex-col justify-end p-3">
                                <p className="text-sm font-bold text-white truncate leading-tight">
                                  {p.name || "Product Name"}
                                </p>
                                <p className="text-xs text-green-400 font-bold">
                                  {p.price ? `K${p.price}` : "Free/Ask"}
                                </p>
                              </div>
                            </>
                          ) : (
                            <div className="w-full h-full p-3 flex flex-col justify-between">
                              <p className="text-sm font-bold truncate">{p.name || "Product Name"}</p>
                              <p className="text-xs text-green-600 font-bold">
                                {p.price ? `K${p.price}` : "Free/Ask"}
                              </p>
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all"></div>
                        </div>
                      ));
                    })()
                  ) : (
                    <div className="col-span-1 p-6 text-center text-muted-foreground">
                      <Store className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      <p className="text-xs">No products added yet</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column - Business Card */}
            <div className="flex flex-col overflow-y-auto pl-2">
              <Card className="overflow-hidden shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] border-none ring-1 ring-black/5 bg-background transition-all duration-500 flex-1 flex flex-col">
              {previewCardType === 'business' ? (
                <>
                  <div className="relative aspect-video bg-muted/30 flex items-center justify-center group overflow-hidden">
                    {business.coverImage ? (
                      <img
                        src={business.coverImage}
                        className="w-full h-full object-cover [image-rendering:auto]"
                        alt="Cover"
                        loading="eager"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-muted-foreground/20">
                        <ImageIcon className="h-12 w-12" />
                        <span className="text-[10px] font-bold uppercase tracking-tighter">
                          Cover Image
                        </span>
                      </div>
                    )}
                    {business.logo && (
                      <div className="absolute bottom-4 left-4 h-16 w-16 rounded-xl border-4 border-background bg-background shadow-xl overflow-hidden">
                        <img
                          src={business.logo}
                          className="w-full h-full object-cover [image-rendering:auto]"
                          alt="Logo"
                          loading="eager"
                        />
                      </div>
                    )}
                  </div>
                  
                  <div className="px-6 pt-6 pb-2 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex items-center gap-4">
                      <div className="h-14 w-14 rounded-2xl bg-muted border border-primary/5 overflow-hidden shrink-0 shadow-sm">
                        {business.logo ? (
                          <img src={business.logo} className="h-full w-full object-cover" alt="Logo" />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-muted-foreground/30 uppercase text-[8px] font-bold">Logo</div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-xl font-bold truncate leading-tight">{business.name || "Business Name"}</h2>
                          <div className="flex flex-col items-end gap-2 shrink-0 mt-5">
                            <Badge variant="outline" className={`text-[9px] h-4 ${
                              isCurrentlyOpen 
                                ? "border-green-600/20 text-green-600 bg-green-600/5" 
                                : "border-red-600/20 text-red-600 bg-red-600/5"
                            }`}>
                              {isCurrentlyOpen ? "Open Now" : "Closed"}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <MapPin className="h-3 w-3 text-muted-foreground" />
                          <span className="text-[10px] text-muted-foreground font-medium truncate">{business.locationName || "Location not set"}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 pt-2 space-y-4">
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {business.description ||
                          "Your business description will appear here. Tell customers what you offer."}
                      </p>
                    </div>

                    <div className="space-y-4 pt-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[10px] font-bold uppercase text-muted-foreground/60 tracking-widest">
                          Featured Products
                        </p>
                        {businessProducts.length > 2 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-5 px-2 text-[9px] font-bold uppercase tracking-wider text-green-600 hover:bg-green-600/10"
                            onClick={() => setShowAllProducts(!showAllProducts)}
                          >
                            {showAllProducts ? 'Show Less' : 'See All'}
                          </Button>
                        )}
                      </div>
                      <div className={`grid gap-3 grid-cols-2`}>
                        {businessProducts.length > 0 ? (
                          (() => {
                            const visibleProducts = showAllProducts 
                              ? businessProducts 
                              : (() => {
                                  const prods = [];
                                  for (let i = 0; i < 2; i++) {
                                    const idx = (carouselIndex + i) % businessProducts.length;
                                    prods.push(businessProducts[idx]);
                                  }
                                  return prods;
                                })();
                            return visibleProducts.map((p: any) => (
                              <div
                                key={p.id}
                                className="relative h-20 bg-muted/30 rounded-xl border border-primary/5 hover:bg-muted/50 transition-all cursor-pointer overflow-hidden animate-in fade-in duration-500 active:scale-[0.98]"
                                onClick={() => setPreviewCardType(p.id)}
                              >
                                {p.images && p.images.length > 0 ? (
                                  <ProductCardImageMiniSlideshow 
                                    images={p.images} 
                                    name={p.name}
                                    price={p.price}
                                  />
                                ) : (
                                  <div className="w-full h-full p-3 flex flex-col justify-center">
                                    <p className="text-[11px] font-bold truncate mb-1">
                                      {p.name || "Product Name"}
                                    </p>
                                    <p className="text-[10px] text-green-600 font-bold">
                                      {p.price ? `K${p.price}` : "Free/Ask"}
                                    </p>
                                  </div>
                                )}
                              </div>
                            ));
                          })()
                        ) : (
                          <>
                            <div className="h-16 bg-muted/50 rounded-xl animate-pulse border border-primary/5"></div>
                            <div className="h-16 bg-muted/50 rounded-xl animate-pulse border border-primary/5"></div>
                          </>
                        )}
                      </div>
                    </div>

                    {business.latitude && business.longitude && (
                      <div className="space-y-2 pt-2">
                        <p className="text-[10px] font-bold uppercase text-muted-foreground/60 tracking-widest">
                          Business Hours
                        </p>
                        <div className="p-3 bg-muted/30 rounded-xl border border-primary/5">
                          <div className="grid grid-cols-3 gap-x-4 gap-y-2">
                            {business.hours.split(" | ").map((hour, idx) => (
                              <p
                                key={idx}
                                className="text-[10px] text-muted-foreground leading-tight"
                              >
                                {hour}
                              </p>
                            )) || (
                              <p className="text-[10px] text-muted-foreground">
                                Hours not set
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="pt-6 border-t flex items-center justify-between flex-wrap gap-3">
                      <div className="flex gap-2">
                        {business.latitude && business.longitude ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 px-2 text-[9px] font-bold rounded-lg border-[#67d450] text-[#67d450] hover:bg-[#67d450]/5 flex items-center gap-1"
                          >
                            <MapPin className="h-3 w-3" />
                            See on Map
                          </Button>
                        ) : (
                          <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center text-[#12532c]">
                            <MapPin className="h-4 w-4" />
                          </div>
                        )}
                        {business.whatsapp && (
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-lg bg-green-500/10 text-green-600 hover:bg-green-500/20"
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
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-lg bg-blue-500/10 text-blue-600 hover:bg-blue-500/20"
                                title="View Phone Number"
                              >
                                <Phone className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-md">
                              <DialogHeader>
                                <DialogTitle>Contact Number</DialogTitle>
                                <DialogDescription>
                                  Call or copy the business phone number.
                                </DialogDescription>
                              </DialogHeader>
                              <div className="flex items-center space-x-2 pt-4">
                                <div className="grid flex-1 gap-2">
                                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Phone Number
                                  </p>
                                  <div className="flex h-10 w-full rounded-lg border border-input bg-muted/30 px-3 py-2 text-sm font-bold ring-offset-background flex items-center">
                                    {business.phone}
                                  </div>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                (() => {
                  const product = businessProducts.find((p: any) => p.id === previewCardType);
                  return product ? (
                    <div className="p-6 space-y-4">
                      <div className="aspect-square bg-muted/30 rounded-xl border border-primary/5 flex items-center justify-center overflow-hidden relative">
                        {product.images && product.images.length > 0 ? (
                          showCustomerView ? (
                            <ProductImageSlideshow images={product.images} name={product.name} />
                          ) : (
                            <img
                              src={product.images[0]}
                              className="w-full h-full object-cover [image-rendering:auto]"
                              alt={product.name}
                              loading="eager"
                            />
                          )
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-muted-foreground/20">
                            <ImageIcon className="h-16 w-16" />
                            <span className="text-[10px] font-bold uppercase tracking-tighter">
                              Product Image
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-xl font-bold truncate leading-tight">
                          {product.name || "Product Name"}
                        </h3>
                        <p className="text-lg font-bold text-green-600">
                          {product.price ? `K${product.price}` : "Price TBD"}
                        </p>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {product.description || "No description provided"}
                        </p>
                      </div>
                    </div>
                  ) : null;
                })()
              )}
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
