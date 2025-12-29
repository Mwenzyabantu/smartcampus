import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Pause,
  Play,
  ArrowLeft,
  Store,
  Image as ImageIcon,
  Layout,
  ArrowRight,
  Clock,
  Plus,
  MapPin,
  Moon,
  Bell,
  Settings,
  User,
  LogOut,
  ChevronDown,
  ChevronUp,
  Trash2,
  Maximize2,
  X,
  MessageCircle,
  Phone,
  Copy,
  Check
} from "lucide-react";
import { useState, useEffect, useRef, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useLocation } from "wouter";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CampusMap, type CampusMapHandle } from "@/components/CampusMap";
import { MapControls } from "@/components/MapControls";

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

import 'react-phone-number-input/style.css'
import PhoneInput from 'react-phone-number-input'

const COUNTRIES = [
  { name: "Zambia", code: "+260", flag: "🇿🇲" },
  { name: "South Africa", code: "+27", flag: "🇿🇦" },
  { name: "Nigeria", code: "+234", flag: "🇳🇬" },
  { name: "Kenya", code: "+254", flag: "🇰🇪" },
  { name: "Zimbabwe", code: "+263", flag: "🇿🇼" },
  { name: "Tanzania", code: "+255", flag: "🇹🇿" },
  { name: "Malawi", code: "+265", flag: "🇲🇼" },
  { name: "Botswana", code: "+267", flag: "🇧🇼" },
  { name: "Namibia", code: "+264", flag: "🇳🇦" },
  { name: "Angola", code: "+244", flag: "🇦🇴" },
  { name: "DR Congo", code: "+243", flag: "🇨🇩" },
  { name: "Uganda", code: "+256", flag: "🇺🇬" },
  { name: "Rwanda", code: "+250", flag: "🇷🇼" },
  { name: "Ghana", code: "+233", flag: "🇬🇭" },
  { name: "United States", code: "+1", flag: "🇺🇸" },
  { name: "United Kingdom", code: "+44", flag: "🇬🇧" },
  { name: "India", code: "+91", flag: "🇮🇳" },
  { name: "China", code: "+86", flag: "🇨🇳" },
].sort((a, b) => a.name === "Zambia" ? -1 : b.name === "Zambia" ? 1 : a.name.localeCompare(a.name));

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

export default function BusinessSetupPage({ onBack, onViewMap, onNavigateToBusiness }: { onBack: () => void; onViewMap?: () => void; onNavigateToBusiness?: () => void }) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const mapRef = useRef<CampusMapHandle>(null);
  const [step, setStep] = useState(1);
  const [mapCenter, setMapCenter] = useState<[number, number]>([-12.8227, 28.2325]);
  const [showLogoUrl, setShowLogoUrl] = useState(false);
  const [showCoverUrl, setShowCoverUrl] = useState(false);
  const [showHours, setShowHours] = useState(false);
  const [showConfirmLocation, setShowConfirmLocation] = useState(false);
  const [tempCoords, setTempCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [previewCardType, setPreviewCardType] = useState<'business' | string>('business');
  const [showCustomerView, setShowCustomerView] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    logo: "",
    coverImage: "",
    description: "",
    extendedDescription: "",
    hours: "",
    isOpen: true,
    whatsapp: "+260",
    whatsappCode: "+260",
    phone: "+260",
    phoneCode: "+260",
    location: "",
    locationName: "",
    latitude: "",
    longitude: "",
    products: [] as any[],
  });

  const [hoursConfig, setHoursConfig] = useState<
    Record<string, { isOpen: boolean; start: string; end: string }>
  >({
    Mon: { isOpen: true, start: "08:00", end: "17:00" },
    Tue: { isOpen: true, start: "08:00", end: "17:00" },
    Wed: { isOpen: true, start: "08:00", end: "17:00" },
    Thu: { isOpen: true, start: "08:00", end: "17:00" },
    Fri: { isOpen: true, start: "08:00", end: "17:00" },
    Sat: { isOpen: false, start: "08:00", end: "17:00" },
    Sun: { isOpen: false, start: "08:00", end: "17:00" },
  });

  const isCurrentlyOpen = useMemo(() => {
    const now = new Date();
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const currentDay = days[now.getDay()];
    const config = hoursConfig[currentDay];
    
    if (!config?.isOpen) return false;
    
    const currentTime = now.getHours() * 60 + now.getMinutes();
    const [startH, startM] = config.start.split(':').map(Number);
    const [endH, endM] = config.end.split(':').map(Number);
    
    const startTime = startH * 60 + startM;
    const endTime = endH * 60 + endM;
    
    return currentTime >= startTime && currentTime <= endTime;
  }, [hoursConfig]);

  // Load form data from localStorage on mount
  useEffect(() => {
    const savedFormData = localStorage.getItem('businessSetupFormData');
    const savedHoursConfig = localStorage.getItem('businessSetupHoursConfig');
    
    if (savedFormData) {
      try {
        setFormData(JSON.parse(savedFormData));
      } catch (e) {
        console.log('Could not parse saved form data');
      }
    }
    
    if (savedHoursConfig) {
      try {
        setHoursConfig(JSON.parse(savedHoursConfig));
      } catch (e) {
        console.log('Could not parse saved hours config');
      }
    }
  }, []);

  // Save form data to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('businessSetupFormData', JSON.stringify(formData));
  }, [formData]);

  // Save hours config to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('businessSetupHoursConfig', JSON.stringify(hoursConfig));
  }, [hoursConfig]);

  const updateField = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Get user's current location to center map if available
  useEffect(() => {
    if (step === 5 && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setMapCenter([position.coords.latitude, position.coords.longitude]);
        },
        (error) => {
          console.log("Using default/last location due to geolocation error:", error.message);
          // If user has already picked a location, use that as center
          if (formData.latitude && formData.longitude) {
            setMapCenter([parseFloat(formData.latitude), parseFloat(formData.longitude)]);
          }
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
  }, [step, formData.latitude, formData.longitude]);

  useEffect(() => {
    const activeDays = Object.entries(hoursConfig)
      .filter(([_, config]) => config.isOpen)
      .map(([day, config]) => `${day}: ${config.start}-${config.end}`);

    updateField(
      "hours",
      activeDays.length > 0 ? activeDays.join(" | ") : "Closed",
    );
  }, [hoursConfig]);

  // Carousel rotation for featured products
  useEffect(() => {
    if (formData.products.length <= 2) return;
    
    const timer = setInterval(() => {
      setCarouselIndex((prev) => (prev + 1) % formData.products.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [formData.products.length]);

  const PRODUCT_CATEGORIES: Record<string, string[]> = {
    "Food & Dining": ["Fast Food", "Cakes & Bakery", "Beverages", "Groceries", "Snacks"],
    "Fashion & Style": ["Men's Wear", "Women's Wear", "Footwear", "Accessories", "Tailoring"],
    "Electronics & Tech": ["Mobile Accessories", "Repairs", "Software Services", "Gadgets"],
    "Academic & Stationaries": ["Printing & Photocopying", "Books & Stationary", "Assignment Help", "Research Services"],
    "Health & Beauty": ["Hair Styling", "Skincare", "Makeup", "Pharmacy"],
    "Logistics & Services": ["Delivery", "Photography", "Event Planning", "Laundry"],
    "Other": ["General"]
  };

  const VARIATION_SUGGESTIONS: Record<string, string[]> = {
    "Footwear": ["Size", "Color", "Material"],
    "Men's Wear": ["Size", "Material", "Color"],
    "Women's Wear": ["Size", "Material", "Color"],
    "Mobile Accessories": ["Type", "Compatibility", "Color"],
    "Gadgets": ["Brand", "Model", "Storage"],
    "Software Services": ["Package", "Platform", "Duration"],
    "Cakes & Bakery": ["Flavor", "Size", "Shape"],
    "Fast Food": ["Size", "Extra"],
    "Beverages": ["Volume", "Type"],
    "Groceries": ["Weight", "Brand"],
    "Repairs": ["Device Type", "Warranty"],
    "Printing & Photocopying": ["Paper Type", "Color Mode"],
    "Photography": ["Package", "Duration"],
    "Laundry": ["Service Type", "Urgency"],
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">Identity & Branding</h2>
              <p className="text-muted-foreground">
                Set up how your business looks on campus.
              </p>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold">Business Name</label>
                <input
                  className="h-12 w-full bg-background border rounded-lg px-4 focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  value={formData.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="e.g. Copperbelt Cakes"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Business Logo</label>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3 p-3 border rounded-xl bg-muted/20">
                    <input
                      type="file"
                      id="logo-upload"
                      className="hidden"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const formDataUpload = new FormData();
                          formDataUpload.append("file", file);
                          try {
                            const res = await fetch("/api/upload", {
                              method: "POST",
                              body: formDataUpload
                            });
                            if (res.ok) {
                              const { url } = await res.json();
                              updateField("logo", url);
                            } else {
                              const errorData = await res.json();
                              toast({
                                title: "Upload failed",
                                description: errorData.message || "Could not upload logo",
                                variant: "destructive",
                              });
                            }
                          } catch (err) {
                            console.error("Upload error:", err);
                          }
                        }
                        e.target.value = '';
                      }}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-lg h-9 px-4 gap-2"
                      onClick={() =>
                        document.getElementById("logo-upload")?.click()
                      }
                    >
                      <ImageIcon className="h-4 w-4" />
                      Upload Logo
                    </Button>
                    {formData.logo && (
                      <span className="text-xs font-medium text-green-600 bg-green-500/10 px-2 py-1 rounded-md">
                        Logo uploaded
                      </span>
                    )}
                  </div>

                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Cover Image</label>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3 p-3 border rounded-xl bg-muted/20">
                    <input
                      type="file"
                      id="cover-upload"
                      className="hidden"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const formDataUpload = new FormData();
                          formDataUpload.append("file", file);
                          try {
                            const res = await fetch("/api/upload", {
                              method: "POST",
                              body: formDataUpload
                            });
                            if (res.ok) {
                              const { url } = await res.json();
                              updateField("coverImage", url);
                            } else {
                              const errorData = await res.json();
                              toast({
                                title: "Upload failed",
                                description: errorData.message || "Could not upload cover image",
                                variant: "destructive",
                              });
                            }
                          } catch (err) {
                            console.error("Upload error:", err);
                          }
                        }
                        e.target.value = '';
                      }}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-lg h-9 px-4 gap-2"
                      onClick={() =>
                        document.getElementById("cover-upload")?.click()
                      }
                    >
                      <ImageIcon className="h-4 w-4" />
                      Upload Cover
                    </Button>
                    {formData.coverImage && (
                        <span className="text-xs font-medium text-green-600 bg-green-500/10 px-2 py-1 rounded-md">
                          Cover uploaded
                        </span>
                      )}
                  </div>

                </div>
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">Business Information</h2>
              <p className="text-muted-foreground">
                Tell customers what your business is about.
              </p>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold">Short Tagline</label>
                <input
                  className="h-12 w-full bg-background border rounded-lg px-4 focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  value={formData.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  placeholder="One sentence about your business"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">
                  Extended Description
                </label>
                <textarea
                  className="min-h-[120px] w-full bg-background border rounded-lg p-4 focus:ring-2 focus:ring-primary/20 outline-none transition-all resize-none"
                  value={formData.extendedDescription}
                  onChange={(e) =>
                    updateField("extendedDescription", e.target.value)
                  }
                  placeholder="Detailed information about your services, history, etc."
                />
              </div>
              <div className="space-y-4">
                <div
                  className="flex items-center justify-between cursor-pointer group/hours bg-muted/20 hover:bg-muted/40 p-3 rounded-xl transition-all border border-muted/30 hover:border-muted-foreground/20"
                  onClick={() => setShowHours(!showHours)}
                >
                  <label className="text-sm font-semibold cursor-pointer">
                    Business Hours
                  </label>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-hover/hours:text-foreground pointer-events-none"
                  >
                    {showHours ? (
                      <>
                        <ChevronUp className="h-3 w-3 mr-1" /> Hide
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3 w-3 mr-1" /> Show Setup
                      </>
                    )}
                  </Button>
                </div>

                {showHours && (
                  <div className="space-y-3 p-4 border rounded-2xl bg-muted/20 animate-in fade-in slide-in-from-top-2 duration-300">
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                      (day) => (
                        <div
                          key={day}
                          className="flex items-center gap-4 p-2 rounded-xl bg-background/50 border border-muted/20"
                        >
                          <Button
                            variant={
                              hoursConfig[day].isOpen ? "default" : "outline"
                            }
                            size="sm"
                            className={`h-8 w-14 p-0 rounded-lg text-[10px] font-bold uppercase transition-all ${
                              hoursConfig[day].isOpen
                                ? "bg-green-600 hover:bg-green-700 border-none shadow-sm shadow-green-600/10"
                                : "text-muted-foreground border-muted/30"
                            }`}
                            onClick={() =>
                              setHoursConfig((prev) => ({
                                ...prev,
                                [day]: {
                                  ...prev[day],
                                  isOpen: !prev[day].isOpen,
                                },
                              }))
                            }
                          >
                            {day}
                          </Button>

                          <div
                            className={`flex-1 flex items-center gap-3 transition-opacity duration-300 ${hoursConfig[day].isOpen ? "opacity-100" : "opacity-30 pointer-events-none"}`}
                          >
                            <div className="flex-1 flex items-center gap-2">
                              <input
                                type="time"
                                className="h-8 w-full bg-background border border-muted/50 rounded px-2 text-[10px] font-medium focus:ring-1 focus:ring-primary/20 outline-none"
                                value={hoursConfig[day].start}
                                onChange={(e) =>
                                  setHoursConfig((prev) => ({
                                    ...prev,
                                    [day]: {
                                      ...prev[day],
                                      start: e.target.value,
                                    },
                                  }))
                                }
                              />
                            </div>
                            <span className="text-muted-foreground/30 text-[10px] shrink-0">
                              to
                            </span>
                            <div className="flex-1 flex items-center gap-2">
                              <input
                                type="time"
                                className="h-8 w-full bg-background border border-muted/50 rounded px-2 text-[10px] font-medium focus:ring-1 focus:ring-primary/20 outline-none"
                                value={hoursConfig[day].end}
                                onChange={(e) =>
                                  setHoursConfig((prev) => ({
                                    ...prev,
                                    [day]: {
                                      ...prev[day],
                                      end: e.target.value,
                                    },
                                  }))
                                }
                              />
                            </div>
                          </div>

                          {!hoursConfig[day].isOpen && (
                            <span className="text-[10px] font-bold uppercase text-muted-foreground/40 pr-2 italic">
                              Closed
                            </span>
                          )}
                        </div>
                      ),
                    )}
                  </div>
                )}
              </div>
              {/* <div className="flex items-center justify-between p-3 px-4 bg-muted/30 rounded-lg border border-muted/20">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold">Currently Open</p>
                  <p className="text-[10px] text-muted-foreground">
                    Toggle status
                  </p>
                </div>
                <Button
                  variant={formData.isOpen ? "default" : "outline"}
                  size="sm"
                  className="h-7 px-3 text-[10px] font-bold uppercase tracking-wider"
                  onClick={() => updateField("isOpen", !formData.isOpen)}
                >
                  {formData.isOpen ? "Close Shop" : "Open Shop"}
                </Button>
              </div> */}
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">Products & Services</h2>
              <p className="text-muted-foreground">
                Add multiple products or services you offer.
              </p>
            </div>

            <div className="space-y-4">
              {formData.products.map((p, i) => (
                <Card key={p.id} className="relative group overflow-visible">
                  <div 
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-muted/30 transition-colors rounded-t-xl"
                    onClick={() => {
                      const newProducts = formData.products.map((item, idx) => ({
                        ...item,
                        isCollapsed: idx === i ? !item.isCollapsed : true
                      }));
                      updateField("products", newProducts);
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
                        {p.type === 'service' ? <Settings className="h-4 w-4 text-primary" /> : <Store className="h-4 w-4 text-primary" />}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm truncate">{p.name || `New ${p.type === 'service' ? 'Service' : 'Product'}`}</h3>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
                          {p.pricing_mode === 'free' ? 'Free' : `${p.price || '0'} K`} • {p.category || 'No Category'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive h-8 w-8"
                        onClick={(e) => {
                          e.stopPropagation();
                          const newProducts = formData.products.filter((_, idx) => idx !== i);
                          updateField("products", newProducts);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      {p.isCollapsed ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronUp className="h-4 w-4 text-muted-foreground" />}
                    </div>
                  </div>

                  {!p.isCollapsed && (
                    <div className="p-4 pt-0 space-y-4 border-t border-muted/20 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="grid gap-3 pt-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Type</label>
                            <select
                              className="h-10 w-full bg-background border rounded-lg px-3 text-xs focus:ring-2 focus:ring-primary/20 outline-none transition-all font-bold"
                              value={p.type || 'product'}
                              onChange={(e) => {
                                const newProducts = [...formData.products];
                                newProducts[i].type = e.target.value as 'product' | 'service';
                                newProducts[i].availability_status = e.target.value === 'service' ? 'available' : 'in_stock';
                                updateField("products", newProducts);
                              }}
                            >
                              <option value="product">Product</option>
                              <option value="service">Service</option>
                            </select>
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Status</label>
                            <select
                              className="h-10 w-full bg-background border rounded-lg px-3 text-xs focus:ring-2 focus:ring-primary/20 outline-none transition-all font-bold"
                              value={p.status || 'active'}
                              onChange={(e) => {
                                const newProducts = [...formData.products];
                                newProducts[i].status = e.target.value;
                                updateField("products", newProducts);
                              }}
                            >
                              <option value="active">Active (Public)</option>
                              <option value="paused">Paused (Private)</option>
                              <option value="draft">Draft (Private)</option>
                            </select>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Availability</label>
                          <select
                            value={p.availability_status || 'in_stock'}
                            onChange={(e) => {
                              const newProducts = [...formData.products];
                              newProducts[i].availability_status = e.target.value as any;
                              updateField("products", newProducts);
                            }}
                            className="h-10 w-full px-3 bg-background border rounded-lg text-xs font-bold focus:ring-2 focus:ring-primary/20 outline-none"
                          >
                            {p.type === 'service' ? (
                              <>
                                <option value="available">Available</option>
                                <option value="unavailable">Unavailable</option>
                              </>
                            ) : (
                              <>
                                <option value="in_stock">In Stock</option>
                                <option value="limited">Limited Stock</option>
                                <option value="out_of_stock">Out of Stock</option>
                              </>
                            )}
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase text-muted-foreground/60 tracking-widest">
                            Pricing
                          </label>
                          <select
                            value={p.pricing_mode || 'fixed'}
                            onChange={(e) => {
                              const newProducts = [...formData.products];
                              newProducts[i].pricing_mode = e.target.value as any;
                              if (e.target.value === 'free') {
                                newProducts[i].price = '';
                              }
                              updateField("products", newProducts);
                            }}
                            className="h-10 w-full px-3 bg-background border rounded-lg text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none"
                          >
                            <option value="fixed">Fixed Price</option>
                            <option value="starting_from">Starting From</option>
                            <option value="free">Free</option>
                            <option value="negotiable">Negotiable</option>
                          </select>
                        </div>
                        {(p.pricing_mode === 'starting_from' || p.pricing_mode === 'fixed' || p.pricing_mode === 'negotiable') && (
                          <div className="flex gap-2">
                            <div className="h-10 flex-1 bg-background border rounded-lg px-3 text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none flex items-center relative">
                              {p.pricing_mode === 'starting_from' && <span className="text-muted-foreground text-sm mr-1">From</span>}
                              {p.pricing_mode === 'negotiable' && <span className="text-muted-foreground text-sm mr-1">Offer</span>}
                              <input
                                type="number"
                                className="h-10 flex-1 bg-background px-0 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                                placeholder={p.pricing_mode === 'negotiable' ? "Enter offer price" : "Enter amount"}
                                value={p.price}
                                onChange={(e) => {
                                  const newProducts = [...formData.products];
                                  newProducts[i].price = e.target.value;
                                  updateField("products", newProducts);
                                }}
                              />
                              <span className="text-muted-foreground text-sm ml-1">K</span>
                            </div>
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold uppercase text-muted-foreground/60 tracking-widest">
                              Category
                            </label>
                            <select
                              className="h-10 w-full px-3 bg-background border rounded-lg text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                              value={p.category || ""}
                              onChange={(e) => {
                                const newProducts = [...formData.products];
                                newProducts[i].category = e.target.value;
                                newProducts[i].subcategory = ""; // Reset subcategory when category changes
                                updateField("products", newProducts);
                              }}
                            >
                              <option value="" disabled>Select Category</option>
                              {Object.keys(PRODUCT_CATEGORIES).map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                              ))}
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold uppercase text-muted-foreground/60 tracking-widest">
                              Subcategory
                            </label>
                            <select
                              className="h-10 w-full px-3 bg-background border rounded-lg text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                              value={p.subcategory || ""}
                              disabled={!p.category}
                              onChange={(e) => {
                                const newProducts = [...formData.products];
                                newProducts[i].subcategory = e.target.value;
                                updateField("products", newProducts);
                              }}
                            >
                              <option value="">Select Subcategory</option>
                              {p.category && PRODUCT_CATEGORIES[p.category]?.map(sub => (
                                <option key={sub} value={sub}>{sub}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <textarea
                          className="min-h-[80px] w-full bg-background border rounded-lg p-3 text-sm focus:ring-2 focus:ring-primary/20 outline-none resize-none"
                          placeholder="Brief description"
                          value={p.description}
                          onChange={(e) => {
                            const newProducts = [...formData.products];
                            newProducts[i].description = e.target.value;
                            updateField("products", newProducts);
                          }}
                        />
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase text-muted-foreground/60 tracking-widest">
                            Images
                          </label>
                          <input
                            type="file"
                            multiple
                            accept="image/*"
                            className="hidden"
                            id={`product-images-${i}`}
                            onChange={async (e) => {
                              const files = Array.from(e.target.files || []);
                              if (files.length === 0) return;
                              
                              const newProducts = [...formData.products];
                              if (!newProducts[i].images) newProducts[i].images = [];
                              
                              for (const file of files) {
                                const formDataUpload = new FormData();
                                formDataUpload.append("file", file);
                                try {
                                  const res = await fetch("/api/upload", {
                                    method: "POST",
                                    body: formDataUpload
                                  });
                                  if (res.ok) {
                                    const { url } = await res.json();
                                    if (!newProducts[i].images.includes(url)) {
                                      newProducts[i].images.push(url);
                                    }
                                  } else {
                                    const errorData = await res.json();
                                    toast({
                                      title: "Upload failed",
                                      description: errorData.message || "Could not upload image",
                                      variant: "destructive",
                                    });
                                  }
                                } catch (err) {
                                  console.error("Upload error:", err);
                                  toast({
                                    title: "Upload error",
                                    description: "A network error occurred during upload",
                                    variant: "destructive",
                                  });
                                }
                              }
                              updateField("products", newProducts);
                              // Reset input so the same file can be selected again if deleted
                              e.target.value = '';
                            }}
                          />
                          <Button
                            variant="outline"
                            className="w-full border-dashed"
                            onClick={() => document.getElementById(`product-images-${i}`)?.click()}
                          >
                            <ImageIcon className="h-4 w-4 mr-2" />
                            Upload Product Images
                          </Button>
                          {p.images && p.images.length > 0 && (
                            <div className="space-y-2">
                              <p className="text-[10px] font-bold text-muted-foreground/60">
                                {p.images.length} image{p.images.length !== 1 ? 's' : ''} added
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {p.images.map((img: string, imgIdx: number) => (
                                  <div key={imgIdx} className="relative h-16 w-16 rounded-lg overflow-hidden border border-muted/30 bg-muted/10">
                                    <img
                                      src={img}
                                      className="w-full h-full object-cover"
                                      alt={`Image ${imgIdx + 1}`}
                                      onError={(e) => {
                                        e.currentTarget.src = '';
                                        e.currentTarget.classList.add('hidden');
                                      }}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const newProducts = [...formData.products];
                                        newProducts[i].images.splice(imgIdx, 1);
                                        updateField("products", newProducts);
                                      }}
                                      className="absolute inset-0 bg-destructive/0 hover:bg-destructive/80 opacity-0 hover:opacity-100 flex items-center justify-center transition-all text-white text-xs font-bold"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase text-muted-foreground/60 tracking-widest">
                            Item Name
                          </label>
                          <input
                            className="h-10 w-full bg-background border rounded-lg px-3 text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none"
                            placeholder="Product/Service Name"
                            value={p.name}
                            onChange={(e) => {
                              const newProducts = [...formData.products];
                              newProducts[i].name = e.target.value;
                              updateField("products", newProducts);
                            }}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
                            Promotions & Signals
                          </label>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[9px] font-bold text-muted-foreground/40 uppercase">Discount %</label>
                              <input
                                type="number"
                                className="h-9 w-full bg-background border rounded-lg px-3 text-xs focus:ring-2 focus:ring-primary/20 outline-none"
                                placeholder="e.g. 20"
                                value={p.discountPercentage || ""}
                                onChange={(e) => {
                                  const newProducts = [...formData.products];
                                  newProducts[i].discountPercentage = parseInt(e.target.value) || null;
                                  updateField("products", newProducts);
                                }}
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[9px] font-bold text-muted-foreground/40 uppercase">Marketing Tag</label>
                              <select
                                className="h-9 w-full bg-background border rounded-lg px-3 text-xs focus:ring-2 focus:ring-primary/20 outline-none"
                                value={p.marketingTags?.[0] || ""}
                                onChange={(e) => {
                                  const newProducts = [...formData.products];
                                  newProducts[i].marketingTags = e.target.value ? [e.target.value] : [];
                                  updateField("products", newProducts);
                                }}
                              >
                                <option value="">None</option>
                                <option value="new">New</option>
                                <option value="popular">Popular</option>
                                <option value="best_value">Best Value</option>
                                <option value="limited_offer">Limited Offer</option>
                              </select>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div 
                            className="flex items-center justify-between cursor-pointer p-3 bg-muted/30 rounded-xl hover:bg-muted/50 transition-colors border border-primary/5"
                            onClick={() => {
                              const newProducts = [...formData.products];
                              newProducts[i] = { ...p, showVariations: !p.showVariations };
                              updateField("products", newProducts);
                            }}
                          >
                            <div className="flex items-center gap-2">
                              <Settings className="h-4 w-4 text-muted-foreground" />
                              <span className="text-xs font-bold uppercase tracking-wider">Variations & Options</span>
                              {p.variations?.length > 0 && (
                                <Badge variant="secondary" className="h-4 text-[9px] px-1 bg-primary/10 text-primary border-none">
                                  {p.variations.length}
                                </Badge>
                              )}
                            </div>
                            {p.showVariations ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                          </div>

                          {p.showVariations && (
                            <div className="space-y-3 p-3 border rounded-xl bg-muted/5 animate-in fade-in slide-in-from-top-1 duration-200">
                              {/* Suggestions */}
                              {(VARIATION_SUGGESTIONS[p.subcategory || p.category] || []).length > 0 && (
                                <div className="space-y-1.5">
                                  <p className="text-[9px] font-bold uppercase text-muted-foreground/30 tracking-widest">Suggestions</p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {VARIATION_SUGGESTIONS[p.subcategory || p.category].map((suggestion) => (
                                      <Button
                                        key={suggestion}
                                        variant="outline"
                                        size="sm"
                                        className="h-6 text-[9px] px-2 rounded-full border-dashed bg-background/30"
                                        onClick={() => {
                                          const newVariations = [...(p.variations || []), { key: suggestion, value: "" }];
                                          const newProducts = [...formData.products];
                                          newProducts[i] = { ...p, variations: newVariations };
                                          updateField("products", newProducts);
                                        }}
                                      >
                                        + {suggestion}
                                      </Button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              <div className="space-y-1.5">
                                {(p.variations || []).map((v: any, vIdx: number) => (
                                  <div key={vIdx} className="flex gap-1.5 items-center">
                                    <input
                                      className="h-8 flex-1 bg-background border rounded-md px-2 text-[11px] focus:ring-1 focus:ring-primary/20 outline-none"
                                      value={v.key}
                                      placeholder="Key (e.g. Size)"
                                      onChange={(e) => {
                                        const newVariations = [...p.variations];
                                        newVariations[vIdx] = { ...v, key: e.target.value };
                                        const newProducts = [...formData.products];
                                        newProducts[i] = { ...p, variations: newVariations };
                                        updateField("products", newProducts);
                                      }}
                                    />
                                    <input
                                      className="h-8 flex-1 bg-background border rounded-md px-2 text-[11px] focus:ring-1 focus:ring-primary/20 outline-none"
                                      value={v.value}
                                      placeholder="Value (e.g. 42)"
                                      onChange={(e) => {
                                        const newVariations = [...p.variations];
                                        newVariations[vIdx] = { ...v, value: e.target.value };
                                        const newProducts = [...formData.products];
                                        newProducts[i] = { ...p, variations: newVariations };
                                        updateField("products", newProducts);
                                      }}
                                    />
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 text-muted-foreground hover:text-destructive rounded-md"
                                      onClick={() => {
                                        const newVariations = [...p.variations];
                                        newVariations.splice(vIdx, 1);
                                        const newProducts = [...formData.products];
                                        newProducts[i] = { ...p, variations: newVariations };
                                        updateField("products", newProducts);
                                      }}
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                ))}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="w-full h-8 border-dashed rounded-lg text-[9px] font-bold uppercase tracking-wider gap-1.5 hover:bg-background transition-colors"
                                  onClick={() => {
                                    const newVariations = [...(p.variations || []), { key: "", value: "" }];
                                    const newProducts = [...formData.products];
                                    newProducts[i] = { ...p, variations: newVariations };
                                    updateField("products", newProducts);
                                  }}
                                >
                                  <Plus className="h-3 w-3" />
                                  Add Custom Variation
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between p-3 bg-muted/20 rounded-lg border border-muted/20">
                            <label className="text-xs font-bold uppercase text-muted-foreground/60 tracking-widest cursor-pointer">
                              Featured
                            </label>
                            <input
                              type="checkbox"
                              checked={p.is_featured || false}
                              onChange={(e) => {
                                const newProducts = [...formData.products];
                                newProducts[i].is_featured = e.target.checked;
                                updateField("products", newProducts);
                              }}
                              className="h-4 w-4 rounded cursor-pointer"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-bold uppercase text-muted-foreground/60 tracking-widest">
                              Badges
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              {['new', 'popular', 'best_value', 'limited_offer'].map((badge) => (
                                <label key={badge} className="flex items-center gap-2 p-2 bg-muted/10 rounded-lg border border-muted/20 cursor-pointer hover:bg-muted/20 transition-colors">
                                  <input
                                    type="checkbox"
                                    checked={(p.badges || []).includes(badge as any)}
                                    onChange={(e) => {
                                      const newProducts = [...formData.products];
                                      if (!newProducts[i].badges) newProducts[i].badges = [];
                                      if (e.target.checked) {
                                        newProducts[i].badges.push(badge as any);
                                      } else {
                                        newProducts[i].badges = newProducts[i].badges.filter((b: string) => b !== badge);
                                      }
                                      updateField("products", newProducts);
                                    }}
                                    className="h-4 w-4 rounded cursor-pointer"
                                  />
                                  <span className="text-xs font-bold capitalize">{badge.replace('_', ' ')}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </Card>
              ))}

              <Button
                variant="outline"
                className="w-full border-dashed h-12"
                onClick={() => {
                  const newProduct = {
                    id: Math.random().toString(),
                    name: "",
                    type: "product" as const,
                    pricing_mode: "fixed" as const,
                    price: "",
                    description: "",
                    category: "",
                    images: [] as string[],
                    is_featured: false,
                    availability_status: "in_stock" as const,
                    badges: [] as any[],
                    isCollapsed: false, // New product expanded
                  };
                  // Collapse all others
                  const updatedProducts = formData.products.map(p => ({ ...p, isCollapsed: true }));
                  updateField("products", [...updatedProducts, newProduct]);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Product or Service
              </Button>
            </div>
          </div>
        );
      case 4:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">Contact & Location</h2>
              <p className="text-muted-foreground">
                Help customers reach you and find your spot.
              </p>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold">WhatsApp Number</label>
                <div className="phone-input-container">
                  <PhoneInput
                    defaultCountry="ZM"
                    international
                    withCountryCallingCode
                    value={formData.whatsapp}
                    onChange={(val) => {
                      // val will be the full international number string
                      if (!val) {
                        updateField("whatsapp", "");
                        return;
                      }

                      // We want to extract the digits of the actual number (excluding country code)
                      const digits = val.replace(/\D/g, "");
                      
                      // For Zambia (+260), the prefix is 3 digits. 3 + 9 = 12 digits.
                      if (val.startsWith('+260') && digits.length > 12) {
                        return;
                      }
                      
                      // Generic fallback to prevent extreme overflow
                      if (digits.length > 15) {
                        return;
                      }

                      updateField("whatsapp", val);
                    }}
                    maxLength={16}
                    className="h-12 w-full bg-background border rounded-lg px-4 focus-within:ring-2 focus-within:ring-primary/20 transition-all font-medium"
                    placeholder="Enter WhatsApp number"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Phone Number</label>
                <div className="phone-input-container">
                  <PhoneInput
                    defaultCountry="ZM"
                    international
                    withCountryCallingCode
                    value={formData.phone}
                    onChange={(val) => {
                      if (!val) {
                        updateField("phone", "");
                        return;
                      }
                      const digits = val.replace(/\D/g, "");
                      if (val.startsWith('+260') && digits.length > 12) {
                        return;
                      }
                      if (digits.length > 15) {
                        return;
                      }
                      updateField("phone", val);
                    }}
                    maxLength={16}
                    className="h-12 w-full bg-background border rounded-lg px-4 focus-within:ring-2 focus-within:ring-primary/20 transition-all font-medium"
                    placeholder="Enter phone number"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">
                  Physical Location
                </label>
                <input
                  className="h-12 w-full bg-background border rounded-lg px-4 focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  value={formData.location}
                  onChange={(e) => updateField("location", e.target.value)}
                  placeholder="e.g. Near Graduation Square, Riverside Campus"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Latitude</label>
                  <input
                    readOnly
                    className="h-12 w-full bg-muted/30 border rounded-lg px-4 outline-none cursor-not-allowed text-muted-foreground"
                    value={formData.latitude}
                    placeholder="Not set"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Longitude</label>
                  <input
                    readOnly
                    className="h-12 w-full bg-muted/30 border rounded-lg px-4 outline-none cursor-not-allowed text-muted-foreground"
                    value={formData.longitude}
                    placeholder="Not set"
                  />
                </div>
              </div>

              <div className="pt-2">
                <Button 
                  variant="outline" 
                  className="w-full h-12 gap-2 border-dashed rounded-xl hover:bg-muted/50 transition-colors"
                  onClick={() => setStep(5)}
                >
                  <MapPin className="h-4 w-4 text-green-600" />
                  Pick Location on Map
                </Button>
              </div>

            </div>
          </div>
        );
      case 5:
        return (
          <div className="flex flex-col h-full space-y-4 animate-in fade-in duration-500">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">Pick Your Spot</h2>
              <p className="text-muted-foreground">
                Click on the map to set your business coordinates.
              </p>
            </div>
            <div className="flex-1 min-h-[400px] border rounded-2xl overflow-hidden relative group">
              <CampusMap 
                ref={mapRef}
                locations={[]}
                center={mapCenter}
                onMapClick={(coords) => {
                  const [lat, lng] = coords;
                  setTempCoords({ lat, lng });
                }}
                onPinClick={(coords) => {
                  const [lat, lng] = coords;
                  setTempCoords({ lat, lng });
                  setShowConfirmLocation(true);
                }}
              />
              <div className="absolute top-4 left-4 right-4 p-3 bg-background/90 backdrop-blur-sm rounded-xl border shadow-lg pointer-events-none z-10 flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-600">
                  <MapPin className="h-4 w-4" />
                </div>
                <p className="text-xs font-medium">Tap anywhere on the map to select your location</p>
              </div>
              <div className="absolute top-24 right-4 z-[20]">
                <MapControls
                  onZoomIn={() => mapRef.current?.zoomIn()}
                  onZoomOut={() => mapRef.current?.zoomOut()}
                  onLocate={() => mapRef.current?.centerOnUser()}
                  onLayerSwitch={() => mapRef.current?.switchLayer()}
                />
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setStep(4)}
                className="flex-1 h-12 rounded-xl"
              >
                Cancel and Go Back
              </Button>
            </div>

            <Dialog open={showConfirmLocation} onOpenChange={setShowConfirmLocation}>
              <DialogContent className="sm:max-w-[320px] p-4 rounded-2xl">
                <DialogHeader className="space-y-1">
                  <DialogTitle className="flex items-center gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-green-600" />
                    Confirm Location
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <p className="text-[11px] text-muted-foreground leading-tight">
                    Use these coordinates for your business?
                  </p>
                  <div className="p-3 bg-muted/30 rounded-xl border border-muted/20">
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="text-muted-foreground uppercase font-bold tracking-widest">Lat</span>
                      <span>{tempCoords?.lat.toFixed(6)}</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-mono mt-1">
                      <span className="text-muted-foreground uppercase font-bold tracking-widest">Lng</span>
                      <span>{tempCoords?.lng.toFixed(6)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-1.5 mt-4">
                  <Button
                    onClick={() => {
                      if (tempCoords) {
                        updateField("latitude", tempCoords.lat.toString());
                        updateField("longitude", tempCoords.lng.toString());
                        setShowConfirmLocation(false);
                        setStep(4);
                        toast({
                          title: "Location Updated",
                          description: "Business coordinates set.",
                        });
                      }
                    }}
                    className="flex-[2] bg-green-600 hover:bg-green-700 text-white rounded-lg h-8 text-[10px] font-bold shadow-sm"
                  >
                    Use Coordinates
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setShowConfirmLocation(false);
                      setTempCoords(null);
                    }}
                    className="flex-1 rounded-lg h-8 text-[10px] font-semibold bg-muted/50"
                  >
                    Reselect
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setShowConfirmLocation(false);
                      setTempCoords(null);
                      setStep(4);
                    }}
                    className="flex-1 rounded-lg h-8 text-[10px] font-semibold text-destructive hover:text-destructive hover:bg-destructive/5 bg-destructive/5"
                  >
                    Cancel
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        );
      default:
        return null;
    }
  };

  const getStepTips = () => {
    switch (step) {
      case 1:
        return "Keep your business name concise and upload a clear logo. This helps customers identify your brand quickly in this application.";
      case 2:
        return "Detailed business hours and a clear description help your customers know exactly why and when to visit your shop.";
      case 3:
        return "List your main products or services with clear prices. High-quality descriptions help build trust with potential customers.";
      case 4:
        return "Make sure your WhatsApp and phone numbers are correct. A specific location description helps customers find you easily on campus.";
      default:
        return "";
    }
  };

  const isStepValid = () => {
    if (step === 1) return formData.name.trim() !== "";
    if (step === 2) return formData.description.trim() !== "";
    if (step === 3) return formData.products.length > 0;
    if (step === 4) {
      const isValid = (num: string) => {
        if (!num) return false;
        const digits = num.replace(/\D/g, "");
        // Zambia (+260) + 9 digits = 12 total digits
        if (num.startsWith("+260")) return digits.length === 12;
        // US (+1) + 9 digits = 10 total digits
        if (num.startsWith("+1")) return digits.length === 10;
        // UK (+44) + 9 digits = 11 total digits
        if (num.startsWith("+44")) return digits.length === 11;
        // Default fallback: assume country code is 1-3 digits, so 10-12 digits total
        return digits.length >= 10 && digits.length <= 15;
      };
      return isValid(formData.whatsapp) && isValid(formData.phone) && formData.location.trim() !== "";
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!isStepValid()) {
      toast({
        title: "Validation Error",
        description: step === 4 ? "Please ensure phone numbers have 9 digits after the country code." : "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    setIsSubmitting(true);
    try {
      // Basic validation
      if (!formData.name) {
        toast({
          title: "Name required",
          description: "Please enter a business name",
          variant: "destructive",
        });
        setStep(1);
        return;
      }

      await apiRequest("POST", "/api/businesses", {
        ...formData,
        category: formData.products[0]?.category || "General",
        status: "live",
      });

      toast({
        title: "Success!",
        description: "Your business is now live on campus.",
      });
      
      // Invalidate queries to ensure profile and map show the new data
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/businesses"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/my-business"] })
      ]);
      
      // Navigate to the business page
      if (onNavigateToBusiness) {
        onNavigateToBusiness();
      } else {
        setLocation("/profile");
      }
    } catch (error: any) {
      toast({
        title: "Publication failed",
        description:
          error.message || "There was an error publishing your business.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      {/* Mini Sub-header */}
      <div className="h-10 flex items-center px-4 gap-4 shrink-0 bg-background/50 backdrop-blur-sm sticky top-0 z-50">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="rounded-full h-8 w-8"
          data-testid="button-back"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="h-8 w-8 bg-green-500/10 rounded-lg flex items-center justify-center">
          <Store className="h-4 w-4 text-green-600" />
        </div>
        <div>
          <h2 className="text-xs font-bold leading-none">
            Set Up Your Business
          </h2>
          <p className="text-[10px] text-muted-foreground">
            Join the campus marketplace
          </p>
        </div>
      </div>
      <div className="flex flex-1 overflow-hidden relative">
        <div className="w-16 hover:w-64 bg-background flex flex-col shrink-0 relative py-8 px-4 transition-all duration-500 ease-in-out border-none group/nav-container overflow-hidden z-40">
          <div className="space-y-6">
            {[
              { id: 1, label: "Identity & Branding" },
              { id: 2, label: "Business Info" },
              { id: 3, label: "Products & Services" },
              { id: 4, label: "Contact & Location" },
            ].map((s) => (
              <div
                key={s.id}
                className={`flex items-center gap-4 cursor-pointer transition-all duration-500 group/item ${
                  step === s.id ? "opacity-100" : "opacity-30 hover:opacity-100"
                }`}
                onClick={() => setStep(s.id)}
              >
                <div
                  className={`h-8 w-8 shrink-0 rounded-xl flex items-center justify-center text-xs font-bold transition-all duration-500 ${
                    step === s.id
                      ? "bg-green-600 text-white shadow-lg shadow-green-600/20 scale-110"
                      : "bg-muted text-muted-foreground group-hover/item:bg-muted-foreground/10"
                  }`}
                >
                  {s.id}
                </div>
                <span
                  className={`text-xs font-bold whitespace-nowrap transition-all duration-500 ${
                    step === s.id
                      ? "opacity-100 translate-x-0"
                      : "opacity-0 -translate-x-4 group-hover/nav-container:opacity-100 group-hover/nav-container:translate-x-0"
                  }`}
                >
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <main className="flex-1 bg-background flex items-start justify-center p-4 md:p-8 md:pt-6 overflow-y-auto">
          <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-8 lg:gap-12">
            <div className="space-y-8">
              {renderStep()}

              <div className="space-y-4 pt-12 border-t">
                <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/60">
                  Help & Tips
                </p>
                <div className="p-8 bg-muted/20 rounded-2xl border border-dashed border-muted/50 flex flex-col items-center justify-center text-center">
                  <Layout className="h-8 w-8 text-muted-foreground/40 mb-3" />
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
                    {getStepTips()}
                  </p>
                </div>
              </div>

              {/* Desktop Navigation buttons */}
              <div className="hidden lg:block">
                <NavigationButtons
                  step={step}
                  setStep={setStep}
                  isSubmitting={isSubmitting}
                  handleSubmit={handleSubmit}
                  isStepValid={isStepValid}
                />
              </div>
              <div className="h-[20vh] hidden lg:block" aria-hidden="true" />
            </div>

            <div className="relative">
              <div className="space-y-6 py-4">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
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

                {/* Card Type Switcher Tabs */}
                <div className="flex gap-2 overflow-x-auto pb-2">
                  <button
                    onClick={() => setPreviewCardType('business')}
                    className={`px-3 py-1.5 text-[10px] font-bold rounded-lg whitespace-nowrap transition-colors ${
                      previewCardType === 'business'
                        ? 'bg-green-600 text-white'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                    data-testid="tab-business-card"
                  >Business Card</button>
                  {formData.products.map((product: any) => (
                    <button
                      key={product.id}
                      onClick={() => setPreviewCardType(product.id)}
                      className={`px-3 py-1.5 text-[10px] font-bold rounded-lg whitespace-nowrap transition-colors ${
                        previewCardType === product.id
                          ? 'bg-purple-600 text-white'
                          : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                      data-testid={`tab-product-card-${product.id}`}
                    >
                      {product.name || 'Product/Service'}
                    </button>
                  ))}
                </div>

                <Card className="overflow-hidden shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] border-none ring-1 ring-black/5 bg-background transition-all duration-500">
                  {previewCardType === 'business' ? (
                    <>
                      <div className="relative aspect-video bg-muted/30 flex items-center justify-center group overflow-hidden">
                        {formData.coverImage ? (
                          <img
                            src={formData.coverImage}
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
                        {formData.logo && (
                          <div className="absolute bottom-4 left-4 h-16 w-16 rounded-xl border-4 border-background bg-background shadow-xl overflow-hidden">
                            <img
                              src={formData.logo}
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
                            {formData.logo ? (
                              <img src={formData.logo} className="h-full w-full object-cover" alt="Logo" />
                            ) : (
                              <div className="h-full w-full flex items-center justify-center text-muted-foreground/30 uppercase text-[8px] font-bold">Logo</div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <h2 className="text-xl font-bold truncate leading-tight">{formData.name || "Business Name"}</h2>
                              <div className="flex flex-col items-end gap-2 shrink-0 mt-5">
                                <Badge variant="outline" className={`text-[9px] h-4 ${
                                  isCurrentlyOpen 
                                    ? "border-green-600/20 text-green-600 bg-green-600/5" 
                                    : "border-red-600/20 text-red-600 bg-red-600/5"
                                }`}>
                                  {isCurrentlyOpen ? "Open Now" : "Closed"}
                                </Badge>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 px-3 text-[10px] font-bold rounded-lg flex items-center gap-2 whitespace-nowrap border-blue-600 dark:border-blue-400 bg-blue-600 dark:bg-blue-500 text-white dark:text-blue-100"
                                  onClick={() => onNavigateToBusiness?.()}
                                  data-testid="button-see-business-page"
                                >
                                  <Store className="h-4 w-4" />
                                  See My Page
                                </Button>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <MapPin className="h-3 w-3 text-muted-foreground" />
                              <span className="text-[10px] text-muted-foreground font-medium truncate">{formData.locationName || formData.location || "Location not set"}</span>
                            </div>
                          </div>
                        </div>
                        <div className="mt-4 flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                          <Badge variant="outline" className="h-6 rounded-full px-3 text-[10px] whitespace-nowrap bg-muted/30">All</Badge>
                          {Array.from(new Set(formData.products.map((p: any) => p.category).filter(Boolean))).map((cat: any) => (
                            <Badge key={cat} variant="outline" className="h-6 rounded-full px-3 text-[10px] whitespace-nowrap">{cat}</Badge>
                          ))}
                        </div>
                      </div>

                      <div className="p-6 pt-2 space-y-4">
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                            {formData.description ||
                              "Your business description will appear here. Tell customers what you offer."}
                          </p>
                        </div>

                        <div className="space-y-4 pt-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[10px] font-bold uppercase text-muted-foreground/60 tracking-widest">
                              Featured Products
                            </p>
                            {formData.products.length > 2 && (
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
                          <div className={`grid gap-3 ${showAllProducts ? 'grid-cols-2' : 'grid-cols-2'}`}>
                            {formData.products.length > 0 ? (
                              (() => {
                                const visibleProducts = showAllProducts 
                                  ? formData.products 
                                  : (() => {
                                      const products = [];
                                      for (let i = 0; i < 2; i++) {
                                        const idx = (carouselIndex + i) % formData.products.length;
                                        products.push(formData.products[idx]);
                                      }
                                      return products;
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

                        {formData.location && (
                          <div className="space-y-2 pt-2">
                            <p className="text-[10px] font-bold uppercase text-muted-foreground/60 tracking-widest">
                              Location
                            </p>
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2 truncate">
                                <MapPin className="h-3.5 w-3.5 text-green-600 shrink-0" />
                                <p className="text-xs font-bold leading-tight uppercase truncate">
                                  {formData.location}
                                </p>
                              </div>
                              {formData.latitude && formData.longitude && (
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="h-7 px-3 text-[10px] font-bold rounded-lg border-green-600/20 text-green-600 hover:bg-green-600/5 shrink-0"
                                  onClick={() => {
                                    localStorage.setItem('businessPinCoords', JSON.stringify({
                                      lat: parseFloat(formData.latitude),
                                      lng: parseFloat(formData.longitude)
                                    }));
                                    onViewMap?.();
                                  }}
                                >
                                  See on Map
                                </Button>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="space-y-2 pt-2">
                          <p className="text-[10px] font-bold uppercase text-muted-foreground/60 tracking-widest">
                            Business Hours
                          </p>
                          <div className="p-3 bg-muted/30 rounded-xl border border-primary/5">
                            <div className="grid grid-cols-3 gap-x-4 gap-y-2">
                              {formData.hours.split(" | ").map((hour, idx) => (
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

                        <div className="pt-6 border-t flex items-center justify-between flex-wrap gap-3">
                          <div className="flex gap-2">
                            {formData.latitude && formData.longitude ? (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 px-2 text-[9px] font-bold rounded-lg border-[#67d450] text-[#67d450] hover:bg-[#67d450]/5 flex items-center gap-1"
                                onClick={() => {
                                  localStorage.setItem('businessPinCoords', JSON.stringify({
                                    lat: parseFloat(formData.latitude),
                                    lng: parseFloat(formData.longitude)
                                  }));
                                  onViewMap?.();
                                }}
                              >
                                <MapPin className="h-3 w-3" />
                                See on Map
                              </Button>
                            ) : (
                              <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center text-[#12532c]">
                                <MapPin className="h-4 w-4" />
                              </div>
                            )}
                            {formData.whatsapp && (
                              <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-lg bg-green-500/10 text-green-600 hover:bg-green-500/20"
                              >
                                <a
                                  href={`https://wa.me/${formData.whatsapp.replace(/\D/g, "")}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="WhatsApp"
                                >
                                  <MessageCircle className="h-4 w-4" />
                                </a>
                              </Button>
                            )}
                            {formData.phone && (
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
                                        {formData.phone}
                                      </div>
                                    </div>
                                    <div className="flex gap-2 self-end">
                                      <Button
                                        size="icon"
                                        variant="outline"
                                        className="h-10 w-10 rounded-lg hover-elevate active-elevate-2"
                                        onClick={() => {
                                          navigator.clipboard.writeText(formData.phone);
                                          toast({
                                            title: "Copied!",
                                            description: "Phone number copied to clipboard.",
                                          });
                                        }}
                                      >
                                        <Copy className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        asChild
                                        variant="default"
                                        size="icon"
                                        className="h-10 w-10 rounded-lg bg-[#67d450] hover:bg-[#5bb844] text-white hover-elevate active-elevate-2"
                                      >
                                        <a href={`tel:${formData.phone}`}>
                                          <Phone className="h-4 w-4" />
                                        </a>
                                      </Button>
                                    </div>
                                  </div>
                                </DialogContent>
                              </Dialog>
                            )}
                          </div>
                          <div className="px-3 py-1.5 bg-muted/50 rounded-full text-[9px] font-bold uppercase tracking-wider text-[#67d450]">
                            Updated just now
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    (() => {
                      const product = formData.products.find((p: any) => p.id === previewCardType);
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
                                  {product.type === 'service' ? 'Service Image' : 'Product Image'}
                                </span>
                              </div>
                            )}
                          </div>
                          {product.images && product.images.length > 1 && (
                            <div className="space-y-1">
                              <p className="text-[9px] font-bold uppercase text-muted-foreground/60 tracking-wider">
                                Additional Images
                              </p>
                              <div className="flex gap-2 overflow-x-auto pb-1">
                                {product.images.slice(1).map((img: string, idx: number) => (
                                  <div key={idx} className="h-12 w-12 rounded-lg flex-shrink-0 overflow-hidden border border-muted/20 bg-muted/10">
                                    <img
                                      src={img}
                                      className="w-full h-full object-cover [image-rendering:auto]"
                                      alt={`Additional ${idx + 1}`}
                                      loading="eager"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                      }}
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          <div className="space-y-2">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-muted-foreground/40 tracking-widest">
                              <span>{product.category || "General"}</span>
                              {product.subcategory && (
                                <>
                                  <ChevronRight className="h-2.5 w-2.5" />
                                  <span>{product.subcategory}</span>
                                </>
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <h3 className="text-xl font-bold truncate leading-tight">
                                {product.name || "Product Name"}
                              </h3>
                              <div className="flex gap-2 flex-wrap">
                                {product.is_featured && (
                                  <Badge className="bg-yellow-500/10 text-yellow-600 border-none text-[9px] font-bold uppercase tracking-wider">
                                    ⭐ Featured
                                  </Badge>
                                )}
                                {product.badges && product.badges.map((badge: string) => (
                                  <Badge key={badge} className={`text-[9px] font-bold uppercase tracking-wider border-none ${
                                    badge === 'new' ? 'bg-blue-500/10 text-blue-600' :
                                    badge === 'popular' ? 'bg-pink-500/10 text-pink-600' :
                                    badge === 'best_value' ? 'bg-green-500/10 text-green-600' :
                                    badge === 'limited_offer' ? 'bg-red-500/10 text-red-600' : ''
                                  }`}>
                                    {badge === 'new' ? '🆕' : badge === 'popular' ? '🔥' : badge === 'best_value' ? '💎' : '⏰'} {badge.replace('_', ' ')}
                                  </Badge>
                                ))}
                                <Badge className={`text-[9px] font-bold uppercase tracking-wider ${
                                  product.type === 'service' 
                                    ? 'bg-blue-500/10 text-blue-600 border-none' 
                                    : 'bg-orange-500/10 text-orange-600 border-none'
                                }`}>
                                  {product.type === 'service' ? 'Service' : 'Product'}
                                </Badge>
                                <Badge className={`text-[9px] font-bold uppercase tracking-wider ${
                                  product.status === 'active' ? 'bg-green-500/10 text-green-600' : 'bg-gray-500/10 text-gray-600'
                                } border-none`}>
                                  {product.status || 'active'}
                                </Badge>
                              </div>
                            </div>
                            <p className="text-lg font-bold text-green-600">
                              {product.pricing_mode === 'free' 
                                ? 'Free' 
                                : product.pricing_mode === 'negotiable' 
                                  ? product.price ? `Offer K${product.price}` : 'Price on Request'
                                  : product.pricing_mode === 'starting_from'
                                    ? product.price ? `From K${product.price}` : 'Price TBD'
                                    : product.price ? `K${product.price}` : "Price TBD"}
                            </p>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                              {product.description || "No description provided"}
                            </p>
                            
                            {product.variations && product.variations.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {product.variations.map((v: any, idx: number) => (
                                  <Badge key={idx} variant="outline" className="text-[9px] h-5 px-1.5 font-medium border-muted/30 bg-muted/5">
                                    <span className="text-muted-foreground mr-1">{v.key}:</span>
                                    <span>{v.value}</span>
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="pt-4 border-t space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold uppercase text-muted-foreground/60 tracking-widest">
                                {product.type === 'service' ? 'Availability' : 'Stock'}
                              </span>
                              <Badge className={`border-none text-[9px] font-bold ${
                                product.availability_status === 'in_stock' ? 'bg-green-500/10 text-green-600' :
                                product.availability_status === 'limited' ? 'bg-yellow-500/10 text-yellow-600' :
                                'bg-red-500/10 text-red-600'
                              }`}>
                                {product.availability_status === 'in_stock' ? 'In Stock' :
                                 product.availability_status === 'limited' ? 'Limited' : 'Out of Stock'}
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold uppercase text-muted-foreground/60 tracking-widest">
                                {product.type === 'service' ? 'Offered By' : 'Sold By'}
                              </span>
                              <span className="text-xs font-bold">
                                {formData.name || "Business"}
                              </span>
                            </div>
                          </div>
                        </div>
                      ) : null;
                    })()
                  )}
                </Card>
                <div className="hidden lg:block h-20" aria-hidden="true" />
                <div className="lg:hidden">
                  <NavigationButtons
                    step={step}
                    setStep={setStep}
                    isSubmitting={isSubmitting}
                    handleSubmit={handleSubmit}
                    isStepValid={isStepValid}
                  />
                </div>
                <div className="lg:hidden h-40 mt-[-27px] mb-[-27px]" aria-hidden="true" />
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function NavigationButtons({
  step,
  setStep,
  isSubmitting,
  handleSubmit,
  isStepValid,
}: {
  step: number;
  setStep: (val: number | ((prev: number) => number)) => void;
  isSubmitting: boolean;
  handleSubmit: () => void;
  isStepValid: () => boolean;
}) {
  return (
    <div className="flex items-center justify-center gap-6 sm:gap-12 mt-8 lg:mt-12 w-full">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setStep((prev) => Math.max(1, prev - 1))}
        disabled={step === 1}
        className="h-10 px-6 sm:px-8 rounded-full font-medium text-xs border border-muted/20 hover:bg-muted/5 transition-all active:scale-95 flex items-center gap-2"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          if (step < 4) {
            setStep((prev) => prev + 1);
          } else {
            handleSubmit();
          }
        }}
        disabled={isSubmitting || !isStepValid()}
        className="h-10 px-6 sm:px-8 rounded-full font-medium text-xs border-[#67d450] text-[#67d450] hover:bg-[#67d450]/5 transition-all active:scale-95 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {step === 4 ? (isSubmitting ? "Saving..." : "Finish") : "Next"}
        {step < 4 && <ArrowRight className="h-4 w-4" />}
      </Button>
    </div>
  );
}
