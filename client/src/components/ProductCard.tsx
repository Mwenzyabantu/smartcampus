import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { type Product } from "@shared/schema";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const isProduct = product.type === "product";
  const isService = product.type === "service";

  const getAvailabilityColor = () => {
    switch (product.availability) {
      case "in_stock":
        return "bg-green-100 text-green-800";
      case "out_of_stock":
        return "bg-red-100 text-red-800";
      case "limited":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getAvailabilityText = () => {
    if (isProduct) {
      if (product.stock === 0 || product.availability === "out_of_stock") {
        return "Out of Stock";
      }
      if (product.availability === "limited" && product.stock) {
        return `Only ${product.stock} left`;
      }
      return "In Stock";
    }
    return null;
  };

  return (
    <Card className="p-3 hover-elevate active-elevate-2" data-testid={`card-product-${product.id}`}>
      {product.images && product.images.length > 0 && (
        <div className="mb-2 rounded overflow-hidden h-32 bg-muted">
          <img
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="flex justify-between items-start gap-2 mb-1">
        <h3 className="font-semibold text-sm flex-1" data-testid={`text-product-name-${product.id}`}>
          {product.name}
        </h3>
        <Badge variant="secondary" className="text-[10px] flex-shrink-0">
          {isProduct ? "Product" : "Service"}
        </Badge>
      </div>

      {product.category && (
        <Badge variant="outline" className="text-[10px] mb-2">
          {product.category}
        </Badge>
      )}

      {product.description && (
        <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{product.description}</p>
      )}

      <div className="space-y-2">
        {product.price && (
          <div className="text-sm font-semibold" data-testid={`text-price-${product.id}`}>
            {product.pricingType === "free" ? "Free" : `$${parseFloat(product.price.toString()).toFixed(2)}`}
            {product.pricingType === "starting_from" && " (Starting from)"}
            {product.pricingType === "negotiable" && " (Negotiable)"}
          </div>
        )}

        {isProduct && product.availability && (
          <div className={`text-xs font-medium rounded px-2 py-1 inline-block ${getAvailabilityColor()}`} data-testid={`text-availability-${product.id}`}>
            {getAvailabilityText()}
          </div>
        )}

        {isService && product.duration && (
          <div className="text-xs text-muted-foreground" data-testid={`text-duration-${product.id}`}>
            <span className="font-medium">Duration:</span> {product.duration}
          </div>
        )}
      </div>
    </Card>
  );
}
