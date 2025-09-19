import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { UserCog, LogOut } from 'lucide-react';

interface User {
  id: string;
  fullName: string;
  email: string;
  role: string;
  churchId: string;
  isImpersonating?: boolean;
  originalSession?: {
    originalUserId: string;
    originalChurchId: string;
    originalUserRole: string;
    impersonationStartTime: string;
  };
}

export default function ImpersonationIndicator() {
  const { toast } = useToast();
  
  const { data: user } = useQuery<User>({
    queryKey: ['/api/auth/user'],
    retry: false,
    refetchOnWindowFocus: false
  });

  const stopImpersonationMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/auth/stop-impersonation');
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Impersonation Stopped",
        description: "Successfully returned to your original super admin session"
      });
      
      // Invalidate user query to refresh user data
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      
      // Redirect to super admin dashboard
      window.location.href = '/super-admin';
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to stop impersonation",
        variant: "destructive"
      });
    }
  });

  // Don't show indicator if user is not impersonating
  if (!user?.isImpersonating || !user.originalSession) {
    return null;
  }

  const startTime = new Date(user.originalSession.impersonationStartTime).toLocaleTimeString();

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-yellow-100 dark:bg-yellow-900 border-b border-yellow-300 dark:border-yellow-600">
      <div className="container mx-auto px-4 py-2">
        <Alert className="border-yellow-300 bg-transparent">
          <UserCog className="h-4 w-4 text-yellow-600 dark:text-yellow-300" />
          <AlertDescription className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-yellow-600 dark:text-yellow-300 border-yellow-300">
                Impersonating
              </Badge>
              <span className="text-sm text-yellow-700 dark:text-yellow-200">
                You are logged in as <strong>{user.fullName}</strong> since {startTime}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => stopImpersonationMutation.mutate()}
              disabled={stopImpersonationMutation.isPending}
              className="text-yellow-700 dark:text-yellow-200 border-yellow-300 hover:bg-yellow-200 dark:hover:bg-yellow-800"
              data-testid="button-stop-impersonation"
            >
              <LogOut className="w-4 h-4 mr-2" />
              {stopImpersonationMutation.isPending ? 'Stopping...' : 'Return to Super Admin'}
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}