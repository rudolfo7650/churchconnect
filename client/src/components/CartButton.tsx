import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";

type CartItem = {
  id: string;
  productId: string;
  quantity: number;
  userId: string;
};

export function CartButton() {
  const [, setLocation] = useLocation();
  
  const { data: cartItems = [] } = useQuery<CartItem[]>({
    queryKey: ['/api/cart'],
    refetchOnWindowFocus: false
  });

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleCartClick = () => {
    setLocation('/shop');
  };

  return (
    <Button 
      variant="ghost" 
      size="icon"
      data-testid="button-cart"
      className="relative text-white"
      onClick={handleCartClick}
    >
      <ShoppingCart className="h-5 w-5" />
      {totalItems > 0 && (
        <Badge 
          variant="destructive" 
          className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
          data-testid="status-cart-count"
        >
          {totalItems > 99 ? '99+' : totalItems}
        </Badge>
      )}
    </Button>
  );
}