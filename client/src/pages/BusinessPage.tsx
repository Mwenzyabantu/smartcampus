import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, MapPin, Phone, MessageCircle, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState, useRef, useEffect } from "react";
import { CampusMap, type CampusMapHandle } from "@/components/CampusMap";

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
  const mapRef = useRef<CampusMapHandle>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([-12.8227, 28.2325]);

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
        <div className="max-w-4xl mx-auto">
          {/* Hero Section */}
          <div className="relative h-64 sm:h-80 bg-muted overflow-hidden">
            {business.coverImage && (
              <img
                src={business.coverImage}
                alt={business.name}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/80" />

            {/* Logo and Name Overlay */}
            <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 flex items-end gap-4">
              {business.logo && (
                <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-xl border-4 border-background overflow-hidden bg-background flex-shrink-0">
                  <img src={business.logo} alt={business.name} className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </div>

          <div className="px-4 sm:px-6 py-6 border-b">
            <div className="space-y-4">
              {/* Status Badge and Description */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold mb-2" data-testid="text-business-title">{business.name}</h2>
                  <p className="text-muted-foreground text-sm" data-testid="text-business-description">
                    {business.description}
                  </p>
                </div>
                <Badge
                  variant={business.isOpen ? "default" : "secondary"}
                  className="flex-shrink-0"
                  data-testid="badge-business-status"
                >
                  {business.isOpen ? "Open Now" : "Closed"}
                </Badge>
              </div>

              {/* Contact Buttons */}
              <div className="flex flex-wrap gap-2 pt-2">
                {business.locationName && (
                  <Button variant="outline" size="sm" className="gap-2" data-testid="button-location">
                    <MapPin className="h-4 w-4" />
                    <span className="hidden sm:inline">{business.locationName}</span>
                    <span className="sm:hidden">Location</span>
                  </Button>
                )}
                {business.phone && (
                  <Button variant="outline" size="sm" className="gap-2" asChild data-testid="button-call">
                    <a href={`tel:${business.phone}`}>
                      <Phone className="h-4 w-4" />
                      <span className="hidden sm:inline">Call</span>
                    </a>
                  </Button>
                )}
                {business.whatsapp && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 bg-green-500/10 hover:bg-green-500/20 text-green-600 border-green-200 hover:border-green-300"
                    asChild
                    data-testid="button-whatsapp"
                  >
                    <a href={`https://wa.me/${business.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-4 w-4" />
                      <span className="hidden sm:inline">WhatsApp</span>
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* About Section */}
          {business.extendedDescription && (
            <div className="px-4 sm:px-6 py-6 border-b">
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2" data-testid="heading-about">
                About
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {business.extendedDescription}
              </p>
            </div>
          )}

          {/* Category Badges */}
          {businessProducts.length > 0 && (
            <div className="px-4 sm:px-6 py-4 border-b">
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                <Badge variant="outline" className="h-6 rounded-full px-3 text-[10px] whitespace-nowrap bg-muted/30 flex-shrink-0">
                  All
                </Badge>
                {Array.from(new Set(businessProducts.map((p) => p.category).filter(Boolean))).map((category: any) => (
                  <Badge key={category} variant="outline" className="h-6 rounded-full px-3 text-[10px] whitespace-nowrap flex-shrink-0">
                    {category}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Hours Section */}
          {business.hours && business.hours !== "Closed" && (
            <div className="px-4 sm:px-6 py-6 border-b">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2" data-testid="heading-hours">
                <Clock className="h-5 w-5" />
                Hours
              </h3>
              <div className="p-3 bg-muted/20 rounded-xl border border-muted/30 grid gap-3">
                {parseHours(business.hours).map((hour, idx) => (
                  <div key={idx} className="flex justify-between items-center text-sm" data-testid={`text-hours-${hour.day}`}>
                    <span className="font-medium text-foreground">{hour.day}</span>
                    <span className="text-muted-foreground font-medium">{hour.times}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Products & Services Section */}
          {businessProducts.length > 0 && (
            <div className="px-4 sm:px-6 py-6 border-b">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2" data-testid="heading-products">
                Featured Products & Services
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {businessProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          )}

          {/* Location Section */}
          {business.latitude && business.longitude && (
            <div className="px-4 sm:px-6 py-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2" data-testid="heading-location">
                <MapPin className="h-5 w-5" />
                Location
              </h3>
              <div className="rounded-xl overflow-hidden border h-80">
                <CampusMap
                  ref={mapRef}
                  center={mapCenter}
                  locations={[]}
                />
              </div>
              {business.locationName && (
                <p className="text-sm text-muted-foreground mt-3" data-testid="text-location-name">
                  {business.locationName}
                </p>
              )}
            </div>
          )}

          {/* Empty State */}
          {businessProducts.length === 0 && (
            <div className="px-4 sm:px-6 py-12 text-center">
              <p className="text-muted-foreground">No products or services added yet.</p>
            </div>
          )}

          {/* Spacing at bottom */}
          <div className="h-8" />
        </div>
      </main>
    </div>
  );
}
