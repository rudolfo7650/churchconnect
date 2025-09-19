import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Settings, CheckCircle, XCircle, TestTube } from "lucide-react";
import type { PaymentProvider, InsertPaymentProvider } from "@shared/schema";
import { insertPaymentProviderSchema } from "@shared/schema";

export default function PaymentProvidersPage() {
  const { toast } = useToast();
  const [addProviderDialogOpen, setAddProviderDialogOpen] = useState(false);

  // Fetch payment providers
  const { data: paymentProviders = [], isLoading: providersLoading } = useQuery<PaymentProvider[]>({
    queryKey: ['/api/super-admin/payment-providers'],
    select: (data) => data || []
  });

  // Create payment provider mutation
  const createProviderMutation = useMutation({
    mutationFn: async (data: InsertPaymentProvider) => {
      return apiRequest('POST', '/api/super-admin/payment-providers', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/payment-providers'] });
      toast({
        title: "Success",
        description: "Payment provider created successfully!"
      });
      setAddProviderDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error", 
        description: error.message || "Failed to create payment provider",
        variant: "destructive"
      });
    }
  });

  // Form for adding payment provider
  const providerForm = useForm<InsertPaymentProvider>({
    resolver: zodResolver(insertPaymentProviderSchema),
    defaultValues: {
      name: '',
      provider: 'stripe',
      isEnabled: true,
      testMode: true,
      supportedCurrencies: ['USD'],
      features: []
    }
  });

  const handleSubmit = (data: InsertPaymentProvider) => {
    createProviderMutation.mutate(data);
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-page-title">
            Payment Providers
          </h1>
          <p className="text-muted-foreground">
            Manage payment providers for church transactions
          </p>
        </div>
        
        <Dialog open={addProviderDialogOpen} onOpenChange={setAddProviderDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-provider">
              <Plus className="w-4 h-4 mr-2" />
              Add Payment Provider
            </Button>
          </DialogTrigger>
          
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Add Payment Provider</DialogTitle>
              <DialogDescription>
                Configure a new payment provider for church transactions
              </DialogDescription>
            </DialogHeader>
            
            <Form {...providerForm}>
              <form onSubmit={providerForm.handleSubmit(handleSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={providerForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Provider Name</FormLabel>
                        <FormControl>
                          <Input placeholder="My Stripe Account" {...field} data-testid="input-provider-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={providerForm.control}
                    name="provider"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Provider Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-provider-type">
                              <SelectValue placeholder="Select provider" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="stripe">Stripe</SelectItem>
                            <SelectItem value="paypal">PayPal</SelectItem>
                            <SelectItem value="flutterwave">Flutterwave</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={providerForm.control}
                  name="webhookUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Webhook URL</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="https://example.com/webhooks/payment" 
                          {...field} 
                          data-testid="input-webhook-url"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={providerForm.control}
                    name="testMode"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Test Mode</FormLabel>
                          <div className="text-muted-foreground text-sm">
                            Run provider in test mode
                          </div>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="switch-test-mode"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={providerForm.control}
                    name="isEnabled"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Enabled</FormLabel>
                          <div className="text-muted-foreground text-sm">
                            Enable this provider
                          </div>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="switch-enabled"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                <div className="flex justify-end space-x-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setAddProviderDialogOpen(false)}
                    data-testid="button-cancel"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createProviderMutation.isPending}
                    data-testid="button-submit"
                  >
                    {createProviderMutation.isPending ? "Creating..." : "Create Provider"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Payment Providers List */}
      <div className="grid gap-4">
        {providersLoading ? (
          <div className="text-center py-8">Loading payment providers...</div>
        ) : paymentProviders.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Settings className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Payment Providers</h3>
              <p className="text-muted-foreground text-center mb-4">
                Add your first payment provider to start processing transactions.
              </p>
              <Button 
                onClick={() => setAddProviderDialogOpen(true)}
                data-testid="button-add-first-provider"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Payment Provider
              </Button>
            </CardContent>
          </Card>
        ) : (
          paymentProviders.map((provider) => (
            <Card key={provider.id} data-testid={`card-provider-${provider.id}`}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg font-medium">
                  {provider.name}
                </CardTitle>
                <div className="flex items-center space-x-2">
                  {provider.testMode && (
                    <Badge variant="outline" className="text-xs">
                      <TestTube className="w-3 h-3 mr-1" />
                      Test Mode
                    </Badge>
                  )}
                  <Badge 
                    variant={provider.isEnabled ? "default" : "secondary"}
                    className="text-xs"
                  >
                    {provider.isEnabled ? (
                      <>
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Enabled
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3 h-3 mr-1" />
                        Disabled
                      </>
                    )}
                  </Badge>
                  <Badge 
                    variant={provider.isConnected ? "default" : "destructive"}
                    className="text-xs"
                  >
                    {provider.isConnected ? "Connected" : "Disconnected"}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="font-medium text-muted-foreground">Provider</div>
                    <div className="capitalize">{provider.provider}</div>
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">Currencies</div>
                    <div>{provider.supportedCurrencies?.join(", ") || "USD"}</div>
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">Monthly Volume</div>
                    <div>${provider.monthlyVolume || "0.00"}</div>
                  </div>
                  <div>
                    <div className="font-medium text-muted-foreground">Transactions</div>
                    <div>{provider.totalTransactions || 0}</div>
                  </div>
                </div>
                
                {provider.webhookUrl && (
                  <div className="mt-3 pt-3 border-t">
                    <div className="text-xs text-muted-foreground mb-1">Webhook URL</div>
                    <div className="text-xs bg-muted p-2 rounded font-mono break-all">
                      {provider.webhookUrl}
                    </div>
                  </div>
                )}
                
                {provider.connectionError && (
                  <div className="mt-3 pt-3 border-t">
                    <div className="text-xs text-destructive">
                      Connection Error: {provider.connectionError}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}