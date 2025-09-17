import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Heart, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertPrayerRequestSchema } from "@shared/schema";
import { z } from "zod";

interface PrayerRequestFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Create form schema (exclude userId and churchId as they're added by backend)
const formSchema = insertPrayerRequestSchema.omit({
  userId: true,
  churchId: true
});

type FormData = z.infer<typeof formSchema>;

const categoryOptions = [
  { value: "health", label: "Health & Healing" },
  { value: "family", label: "Family & Relationships" },
  { value: "spiritual", label: "Spiritual Growth" },
  { value: "financial", label: "Financial Provision" },
  { value: "other", label: "Other" }
];

export function PrayerRequestForm({ open, onOpenChange }: PrayerRequestFormProps) {
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "spiritual",
      isAnonymous: false
    }
  });

  const createPrayerMutation = useMutation({
    mutationFn: async (data: FormData) => {
      // Ensure clean data format
      const cleanData = {
        title: data.title.trim(),
        description: data.description.trim(),
        category: data.category,
        isAnonymous: Boolean(data.isAnonymous)
      };
      return apiRequest('POST', '/api/prayer-requests', cleanData);
    },
    onSuccess: () => {
      // Invalidate and refetch prayer requests
      queryClient.invalidateQueries({ queryKey: ['/api/prayer-requests'] });
      toast({
        title: "Prayer request submitted",
        description: "Your prayer request has been shared with the community."
      });
      form.reset();
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit prayer request. Please try again.",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: FormData) => {
    createPrayerMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-primary" />
            Submit Prayer Request
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Brief title for your prayer request"
                      data-testid="input-prayer-title"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Please share details about your prayer request..."
                      className="min-h-[100px]"
                      data-testid="input-prayer-description"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category *</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-prayer-category">
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {categoryOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isAnonymous"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value || false}
                      onCheckedChange={field.onChange}
                      data-testid="checkbox-anonymous"
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>
                      Submit anonymously
                    </FormLabel>
                    <p className="text-xs text-muted-foreground">
                      Your name will not be shown with this prayer request
                    </p>
                  </div>
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={createPrayerMutation.isPending}
                data-testid="button-cancel-prayer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createPrayerMutation.isPending}
                data-testid="button-submit-prayer"
              >
                {createPrayerMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Heart className="w-4 h-4 mr-2" />
                    Submit Prayer Request
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}