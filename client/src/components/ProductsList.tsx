import { useQuery } from "@tanstack/react-query";
import { type Product } from "@shared/schema";
import { ProductCard } from "./ProductCard";
import { Skeleton } from "@/components/ui/skeleton";

interface ProductsListProps {
  businessId: string;
}

export function ProductsList({ businessId }: ProductsListProps) {
  const { data: products, isLoading, error } = useQuery<Product[]>({
    queryKey: ["/api/products", businessId],
    queryFn: async () => {
      const response = await fetch(`/api/products?businessId=${businessId}`);
      if (!response.ok) throw new Error("Failed to fetch products");
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-48" />
        ))}
      </div>
    );
  }

  if (error || !products) {
    return <p className="text-muted-foreground">Failed to load products</p>;
  }

  const productsOnly = products.filter((p) => p.type === "product");
  const servicesOnly = products.filter((p) => p.type === "service");

  return (
    <div className="space-y-6">
      {productsOnly.length > 0 && (
        <div>
          <h3 className="font-semibold text-lg mb-3" data-testid="text-products-heading">Products</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {productsOnly.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      )}

      {servicesOnly.length > 0 && (
        <div>
          <h3 className="font-semibold text-lg mb-3" data-testid="text-services-heading">Services</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {servicesOnly.map((service) => (
              <ProductCard key={service.id} product={service} />
            ))}
          </div>
        </div>
      )}

      {products.length === 0 && (
        <p className="text-center text-muted-foreground py-8">No products or services yet</p>
      )}
    </div>
  );
}
