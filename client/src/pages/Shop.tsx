import { ProductCard } from "@/components/ProductCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Search, ShoppingBag } from "lucide-react";
import { useState } from "react";

export default function Shop() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [cartItems, setCartItems] = useState(3); // todo: remove mock functionality
  
  // todo: remove mock functionality - replace with real API data
  const mockProducts = [
    {
      id: "1",
      name: "Daily Devotional Book",
      description: "A year-long journey through daily scripture readings and reflections.",
      price: 19.99,
      category: "books" as const,
      inStock: true,
      imageUrl: ""
    },
    {
      id: "2",
      name: "Worship Music CD",
      description: "Collection of our favorite worship songs recorded by our church choir.",
      price: 15.99,
      category: "music" as const,
      inStock: true
    },
    {
      id: "3",
      name: "Church Connect T-Shirt",
      description: "Comfortable cotton t-shirt with our church logo. Available in multiple sizes.",
      price: 24.99,
      category: "apparel" as const,
      inStock: false
    },
    {
      id: "4",
      name: "Prayer Journal",
      description: "Beautiful leather-bound journal for recording your prayers and reflections.",
      price: 29.99,
      category: "accessories" as const,
      inStock: true
    },
    {
      id: "5",
      name: "Sermon Series Download",
      description: "Complete audio series on 'Walking in Faith' - 8 powerful messages.",
      price: 12.99,
      category: "digital" as const,
      inStock: true,
      isDigital: true
    },
    {
      id: "6",
      name: "Study Bible",
      description: "NIV Study Bible with extensive notes and cross-references.",
      price: 45.99,
      category: "books" as const,
      inStock: true
    }
  ];

  const categories = [
    { value: "all", label: "All Items" },
    { value: "books", label: "Books" },
    { value: "music", label: "Music" },
    { value: "apparel", label: "Apparel" },
    { value: "accessories", label: "Accessories" },
    { value: "digital", label: "Digital" }
  ];

  const filteredProducts = mockProducts.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display" data-testid="text-page-title">
            Church Shop
          </h1>
          <p className="text-muted-foreground">
            Books, music, and resources to support your faith journey
          </p>
        </div>
        <Button data-testid="button-view-cart">
          <ShoppingCart className="w-4 h-4 mr-2" />
          Cart ({cartItems})
        </Button>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {categories.map(category => (
                <Button
                  key={category.value}
                  variant={selectedCategory === category.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(category.value)}
                  data-testid={`button-filter-${category.value}`}
                >
                  {category.label}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map(product => (
          <ProductCard key={product.id} {...product} />
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <ShoppingBag className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No products found</h3>
            <p className="text-muted-foreground">
              Try adjusting your search terms or filters
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}