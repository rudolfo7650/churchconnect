import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart } from "lucide-react";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ProductCardProps {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  category: "books" | "music" | "apparel" | "accessories" | "digital";
  inStock: boolean;
  isDigital?: boolean;
}

const categoryLabels = {
  books: "Books",
  music: "Music",
  apparel: "Apparel", 
  accessories: "Accessories",
  digital: "Digital"
};

export function ProductCard({
  id,
  name,
  description,
  price,
  imageUrl,
  category,
  inStock,
  isDigital = false
}: ProductCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const addToCartMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', '/api/cart/add', { productId: id, quantity: 1 });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
      toast({
        title: "Added to Cart",
        description: `${name} has been added to your cart.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add item to cart",
        variant: "destructive",
      });
    },
  });

  const handleAddToCart = () => {
    addToCartMutation.mutate();
  };

  return (
    <Card className="hover-elevate" data-testid={`card-product-${id}`}>
      <div className="relative h-48 bg-muted rounded-t-md overflow-hidden">
        {!inStock && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <span className="text-white font-semibold">Out of Stock</span>
          </div>
        )}
        <Badge 
          className="absolute top-3 left-3 bg-accent text-accent-foreground" 
          data-testid={`badge-category-${id}`}
        >
          {categoryLabels[category]}
        </Badge>
        {isDigital && (
          <Badge className="absolute top-3 right-3 bg-primary text-primary-foreground">
            Digital
          </Badge>
        )}
      </div>
      
      <CardHeader className="pb-3">
        <h3 className="font-semibold text-lg font-display" data-testid={`text-name-${id}`}>
          {name}
        </h3>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground line-clamp-2" data-testid={`text-description-${id}`}>
          {description}
        </p>
        
        <div className="flex items-center justify-between">
          <div className="text-2xl font-bold text-primary" data-testid={`text-price-${id}`}>
            ${typeof price === 'number' ? price.toFixed(2) : parseFloat(price || '0').toFixed(2)}
          </div>
          
          <Button
            onClick={handleAddToCart}
            disabled={!inStock || addToCartMutation.isPending}
            data-testid={`button-add-cart-${id}`}
          >
            <ShoppingCart className="w-4 h-4 mr-2" />
            {addToCartMutation.isPending ? "Adding..." : "Add to Cart"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}