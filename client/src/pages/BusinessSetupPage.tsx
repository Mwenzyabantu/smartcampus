import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { 
  ArrowLeft, 
  Store, 
  MapPin, 
  Plus, 
  Image as ImageIcon,
  Layout,
  Clock,
  Briefcase,
  Smartphone,
  CheckCircle2,
  Trash2,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { CampusMap } from "@/components/CampusMap";
import { MapControls } from "@/components/MapControls";
import { BusinessCard } from "@/components/BusinessCard";
import { EventCard } from "@/components/EventCard";
import { RoomCard } from "@/components/RoomCard";

interface Product {
  id: string;
  name: string;
  type: "product" | "service";
  pricing_mode: "fixed" | "starting" | "variable";
  price: string;
  description: string;
  category: string;
  images: string[];
  is_featured: boolean;
  availability_status: "in_stock" | "limited" | "out_of_stock";
  badges: ("new" | "popular" | "best_value" | "limited_offer")[];
}

interface BusinessFormData {
  name: string;
  description: string;
  logo: string;
  coverImage: string;
  category: string;
  whatsapp: string;
  phone: string;
  location: string;
  latitude: string;
  longitude: string;
  openingHours: string;
  products: Product[];
}

export default function BusinessSetupPage({ onBack }: { onBack: () => void }) {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const mapRef = useRef<any>(null);
  const [previewCardType, setPreviewCardType] = useState<'business' | string>('business');
  
  const [formData, setFormData] = useState<BusinessFormData>({
    name: "",
    description: "",
    logo: "",
    coverImage: "",
    category: "General",
    whatsapp: "",
    phone: "",
    location: "",
    latitude: "",
    longitude: "",
    openingHours: "",
    products: []
  });

  const [showConfirmLocation, setShowConfirmLocation] = useState(false);
  const [tempCoords, setTempCoords] = useState<{ lat: number; lng: number } | null>(null);
  const mapCenter: [number, number] = [-12.82, 28.23];

  const updateField = (field: keyof BusinessFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const NavigationButtons = ({ 
    step, 
    setStep, 
    isSubmitting, 
    handleSubmit 
  }: { 
    step: number, 
    setStep: (s: number) => void, 
    isSubmitting: boolean, 
    handleSubmit: () => void 
  }) => (
    <div className="flex gap-3">
      {step > 1 && (
        <Button
          variant="outline"
          onClick={() => setStep(step - 1)}
          className="flex-1 h-12 rounded-xl font-bold"
        >
          Back
        </Button>
      )}
      <Button
        onClick={() => step < 4 ? setStep(step + 1) : handleSubmit()}
        disabled={isSubmitting}
        className="flex-[2] h-12 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold shadow-lg shadow-green-600/20"
      >
        {isSubmitting ? "Publishing..." : step === 4 ? "Publish Business" : "Continue"}
      </Button>
    </div>
  );

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">Identity & Branding</h2>
              <p className="text-muted-foreground">Give your business a name and a visual identity.</p>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold">Business Name</label>
                <input
                  className="h-12 w-full bg-background border rounded-lg px-4 focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  value={formData.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="e.g. Riverside Cafe"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Logo</label>
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-xl bg-muted flex items-center justify-center overflow-hidden border">
                      {formData.logo ? (
                        <img src={formData.logo} className="w-full h-full object-cover" alt="Logo" />
                      ) : (
                        <ImageIcon className="h-6 w-6 text-muted-foreground/40" />
                      )}
                    </div>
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
                      onClick={() => document.getElementById('logo-upload')?.click()}
                    >
                      Upload File
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Cover Image</label>
                  <div className="flex items-center gap-4">
                    <div className="h-16 flex-1 rounded-xl bg-muted flex items-center justify-center overflow-hidden border">
                      {formData.coverImage ? (
                        <img src={formData.coverImage} className="w-full h-full object-cover" alt="Cover" />
                      ) : (
                        <ImageIcon className="h-6 w-6 text-muted-foreground/40" />
                      )}
                    </div>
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
                      onClick={() => document.getElementById('cover-upload')?.click()}
                    >
                      Upload File
                    </Button>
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
              <h2 className="text-2xl font-bold">Business Info</h2>
              <p className="text-muted-foreground">Describe what you offer and your working hours.</p>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold">Description</label>
                <textarea
                  className="w-full bg-background border rounded-lg p-4 focus:ring-2 focus:ring-primary/20 outline-none transition-all min-h-[120px]"
                  value={formData.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  placeholder="Tell campus about your business..."
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Opening Hours</label>
                <input
                  className="h-12 w-full bg-background border rounded-lg px-4 focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  value={formData.openingHours}
                  onChange={(e) => updateField("openingHours", e.target.value)}
                  placeholder="e.g. Mon-Fri: 08:00 - 18:00"
                />
              </div>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">Products & Services</h2>
              <p className="text-muted-foreground">Add the items you want to showcase.</p>
            </div>
            <div className="space-y-4">
              {formData.products.map((p, i) => (
                <Card key={p.id} className="p-4 border-2 border-muted/20 relative group overflow-visible">
                  <button
                    onClick={() => {
                      const newProducts = formData.products.filter((_, idx) => idx !== i);
                      updateField("products", newProducts);
                    }}
                    className="absolute -top-3 -right-3 h-8 w-8 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-muted-foreground/60 tracking-widest">Name</label>
                        <input
                          className="h-10 w-full bg-background border rounded-lg px-3 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                          value={p.name}
                          onChange={(e) => {
                            const newProducts = [...formData.products];
                            newProducts[i].name = e.target.value;
                            updateField("products", newProducts);
                          }}
                          placeholder="Product name"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase text-muted-foreground/60 tracking-widest">Type</label>
                          <select
                            value={p.type}
                            onChange={(e) => {
                              const newProducts = [...formData.products];
                              newProducts[i].type = e.target.value as any;
                              updateField("products", newProducts);
                            }}
                            className="h-10 w-full px-3 bg-background border rounded-lg text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                          >
                            <option value="product">Product</option>
                            <option value="service">Service</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase text-muted-foreground/60 tracking-widest">Price (K)</label>
                          <input
                            className="h-10 w-full bg-background border rounded-lg px-3 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                            value={p.price}
                            onChange={(e) => {
                              const newProducts = [...formData.products];
                              newProducts[i].price = e.target.value;
                              updateField("products", newProducts);
                            }}
                            placeholder="0.00"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-muted-foreground/60 tracking-widest">Images</label>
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
                                const res = await fetch("/api/upload", { method: "POST", body: formDataUpload });
                                if (res.ok) {
                                  const { url } = await res.json();
                                  if (!newProducts[i].images.includes(url)) newProducts[i].images.push(url);
                                }
                              } catch (err) { console.error(err); }
                            }
                            updateField("products", newProducts);
                            e.target.value = '';
                          }}
                        />
                        <Button
                          variant="outline"
                          className="w-full border-dashed"
                          onClick={() => document.getElementById(`product-images-${i}`)?.click()}
                        >
                          <ImageIcon className="h-4 w-4 mr-2" />
                          Upload Images
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-muted-foreground/60 tracking-widest">Availability</label>
                        <select
                          value={p.availability_status}
                          onChange={(e) => {
                            const newProducts = [...formData.products];
                            newProducts[i].availability_status = e.target.value as any;
                            updateField("products", newProducts);
                          }}
                          className="h-10 w-full px-3 bg-background border rounded-lg text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                        >
                          <option value="in_stock">In Stock</option>
                          <option value="limited">Limited</option>
                          <option value="out_of_stock">Out of Stock</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-muted-foreground/60 tracking-widest">Badges</label>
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
                                className="h-4 w-4 rounded"
                              />
                              <span className="text-[10px] font-bold capitalize">{badge.replace('_', ' ')}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
              <Button
                variant="outline"
                className="w-full border-dashed h-12"
                onClick={() => {
                  const newProduct: Product = {
                    id: Math.random().toString(),
                    name: "",
                    type: "product",
                    pricing_mode: "fixed",
                    price: "",
                    description: "",
                    category: "",
                    images: [],
                    is_featured: true,
                    availability_status: "in_stock",
                    badges: [],
                  };
                  updateField("products", [...formData.products, newProduct]);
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
              <p className="text-muted-foreground">How can customers find and reach you?</p>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold">WhatsApp</label>
                  <input
                    className="h-12 w-full bg-background border rounded-lg px-4 focus:ring-2 focus:ring-primary/20 outline-none"
                    value={formData.whatsapp}
                    onChange={(e) => updateField("whatsapp", e.target.value)}
                    placeholder="097..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Phone</label>
                  <input
                    className="h-12 w-full bg-background border rounded-lg px-4 focus:ring-2 focus:ring-primary/20 outline-none"
                    value={formData.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    placeholder="097..."
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Location Description</label>
                <input
                  className="h-12 w-full bg-background border rounded-lg px-4 focus:ring-2 focus:ring-primary/20 outline-none"
                  value={formData.location}
                  onChange={(e) => updateField("location", e.target.value)}
                  placeholder="e.g. Near Graduation Square"
                />
              </div>
              <Button 
                variant="outline" 
                className="w-full h-12 border-dashed"
                onClick={() => setStep(5)}
              >
                <MapPin className="h-4 w-4 mr-2 text-green-600" />
                {formData.latitude ? "Change Map Location" : "Pick Location on Map"}
              </Button>
            </div>
          </div>
        );
      case 5:
        return (
          <div className="space-y-4 flex flex-col h-full">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">Pick Your Spot</h2>
              <p className="text-muted-foreground">Tap on the map to set your coordinates.</p>
            </div>
            <div className="flex-1 min-h-[400px] border rounded-2xl overflow-hidden relative">
              <CampusMap 
                ref={mapRef}
                locations={[]}
                center={mapCenter}
                onMapClick={(coords: [number, number]) => {
                  setTempCoords({ lat: coords[0], lng: coords[1] });
                  setShowConfirmLocation(true);
                }}
              />
            </div>
            <Button variant="outline" onClick={() => setStep(4)} className="h-12 w-full">Cancel</Button>
            
            <Dialog open={showConfirmLocation} onOpenChange={setShowConfirmLocation}>
              <DialogContent className="sm:max-w-[320px]">
                <DialogHeader><DialogTitle>Confirm Location</DialogTitle></DialogHeader>
                <p className="text-sm text-muted-foreground">Use these coordinates for your business?</p>
                <DialogFooter className="flex-row gap-2">
                  <Button variant="outline" onClick={() => setShowConfirmLocation(false)} className="flex-1">Reselect</Button>
                  <Button 
                    onClick={() => {
                      if (tempCoords) {
                        updateField("latitude", tempCoords.lat.toString());
                        updateField("longitude", tempCoords.lng.toString());
                        setShowConfirmLocation(false);
                        setStep(4);
                      }
                    }}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                  >Confirm</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        );
      default: return null;
    }
  };

  const getStepTips = () => {
    switch (step) {
      case 1: return "Upload a clear logo and cover image to make your business stand out.";
      case 2: return "Be descriptive! Let customers know what makes your business special.";
      case 3: return "Add at least one product or service to help customers understand what you offer.";
      case 4: return "Correct contact info ensures customers can reach you easily.";
      default: return "";
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      if (!formData.name) {
        toast({ title: "Name required", variant: "destructive" });
        setStep(1);
        return;
      }
      await apiRequest("POST", "/api/businesses", { ...formData, category: "General", status: "live" });
      toast({ title: "Success!", description: "Your business is now live." });
      queryClient.invalidateQueries({ queryKey: ["/api/businesses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-business"] });
      setLocation("/profile");
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      <div className="h-10 flex items-center px-4 gap-4 shrink-0 bg-background/50 backdrop-blur-sm sticky top-0 z-50">
        <Button variant="ghost" size="icon" onClick={onBack} className="h-8 w-8"><ArrowLeft className="h-4 w-4" /></Button>
        <div className="h-8 w-8 bg-green-500/10 rounded-lg flex items-center justify-center"><Store className="h-4 w-4 text-green-600" /></div>
        <div>
          <h2 className="text-xs font-bold leading-none">Set Up Your Business</h2>
          <p className="text-[10px] text-muted-foreground">Join the campus marketplace</p>
        </div>
      </div>
      
      <div className="flex flex-1 overflow-hidden relative">
        <div className="w-16 hover:w-64 bg-background flex flex-col shrink-0 py-8 px-4 transition-all duration-500 border-r overflow-hidden group/nav">
          <div className="space-y-6">
            {[1, 2, 3, 4].map(s => (
              <div key={s} onClick={() => setStep(s)} className={`flex items-center gap-4 cursor-pointer ${step === s ? "opacity-100" : "opacity-30"}`}>
                <div className={`h-8 w-8 rounded-xl flex items-center justify-center text-xs font-bold ${step === s ? "bg-green-600 text-white" : "bg-muted text-muted-foreground"}`}>{s}</div>
                <span className={`text-xs font-bold whitespace-nowrap transition-opacity duration-300 opacity-0 group-hover/nav:opacity-100`}>
                  {s === 1 ? "Branding" : s === 2 ? "Info" : s === 3 ? "Products" : "Contact"}
                </span>
              </div>
            ))}
          </div>
        </div>

        <main className="flex-1 bg-background flex items-start justify-center p-4 md:p-8 overflow-y-auto">
          <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-8">
            <div className="space-y-8">
              {renderStep()}
              {step < 5 && (
                <>
                  <div className="p-8 bg-muted/20 rounded-2xl border border-dashed flex flex-col items-center text-center">
                    <Layout className="h-8 w-8 text-muted-foreground/40 mb-3" />
                    <p className="text-sm text-muted-foreground max-w-sm">{getStepTips()}</p>
                  </div>
                  <NavigationButtons step={step} setStep={setStep} isSubmitting={isSubmitting} handleSubmit={handleSubmit} />
                </>
              )}
            </div>
            
            <div className="hidden lg:block">
              <div className="sticky top-4 space-y-6">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Live Preview</p>
                <Card className="overflow-hidden shadow-xl border-none ring-1 ring-black/5">
                  <div className="aspect-video bg-muted/30 relative">
                    {formData.coverImage && <img src={formData.coverImage} className="w-full h-full object-cover" alt="Cover" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-background border p-1 overflow-hidden">
                          {formData.logo ? <img src={formData.logo} className="w-full h-full object-contain" alt="Logo" /> : <Store className="h-full w-full p-1" />}
                        </div>
                        <div className="text-white">
                          <h3 className="text-sm font-bold truncate max-w-[180px]">{formData.name || "Business Name"}</h3>
                          <div className="flex items-center gap-1 text-[10px] opacity-80"><MapPin className="h-3 w-3" /><span>{formData.location || "Campus Location"}</span></div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <CardContent className="p-4 space-y-4">
                    <p className="text-xs text-muted-foreground line-clamp-2">{formData.description || "Describe your business..."}</p>
                    <div className="flex items-center gap-2 text-[10px] font-bold text-green-600 bg-green-500/5 p-2 rounded-lg"><Clock className="h-3 w-3" /><span>{formData.openingHours || "Working hours..."}</span></div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
