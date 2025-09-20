import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  Users, 
  Search, 
  Filter, 
  Plus, 
  Download, 
  Upload, 
  Eye, 
  Edit, 
  UserCog, 
  Lock, 
  LogIn, 
  Trash2,
  MoreVertical,
  ArrowUpDown
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

type User = {
  id: string;
  fullName: string;
  email?: string;
  role: 'member' | 'churchAdmin' | 'superAdmin';
  churchId?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

type Church = {
  id: string;
  name: string;
  isActive: boolean;
};

export function MemberManagement() {
  const { toast } = useToast();
  
  // State management
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [churchFilter, setChurchFilter] = useState<string>("all");
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortField, setSortField] = useState<string>("fullName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  // Fetch users
  const { data: users = [], isLoading: usersLoading, error: usersError } = useQuery({
    queryKey: ['/api/super-admin/users'],
    staleTime: 30000, // 30 seconds
  });

  // Fetch churches for filter
  const { data: churches = [] } = useQuery({
    queryKey: ['/api/super-admin/churches'],
    staleTime: 60000, // 1 minute
  });

  // Filter and sort users
  const filteredAndSortedUsers = useMemo(() => {
    let filtered = users as User[];

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter((user: User) =>
        user.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (user.email && user.email.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Apply role filter
    if (roleFilter && roleFilter !== "all") {
      filtered = filtered.filter((user: User) => user.role === roleFilter);
    }

    // Apply status filter
    if (statusFilter && statusFilter !== "all") {
      const isActive = statusFilter === "active";
      filtered = filtered.filter((user: User) => user.isActive === isActive);
    }

    // Apply church filter
    if (churchFilter && churchFilter !== "all") {
      filtered = filtered.filter((user: User) => user.churchId === churchFilter);
    }

    // Sort users
    filtered.sort((a: User, b: User) => {
      const aValue = a[sortField as keyof User] || "";
      const bValue = b[sortField as keyof User] || "";
      
      if (sortDirection === "asc") {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

    return filtered;
  }, [users, searchQuery, roleFilter, statusFilter, churchFilter, sortField, sortDirection]);

  // Pagination
  const totalUsers = filteredAndSortedUsers.length;
  const totalPages = Math.ceil(totalUsers / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedUsers = filteredAndSortedUsers.slice(startIndex, startIndex + pageSize);

  // Mutations
  const updateUserRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      return apiRequest('PATCH', `/api/super-admin/users/${userId}/role`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/users'] });
      toast({ title: "Success", description: "User role updated successfully!" });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update user role",
        variant: "destructive"
      });
    }
  });

  const updateUserStatusMutation = useMutation({
    mutationFn: async ({ userId, isActive }: { userId: string; isActive: boolean }) => {
      return apiRequest('PATCH', `/api/super-admin/users/${userId}/status`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/users'] });
      toast({ title: "Success", description: "User status updated successfully!" });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update user status",
        variant: "destructive"
      });
    }
  });

  const resetPinMutation = useMutation({
    mutationFn: async (userId: string) => {
      return apiRequest('POST', `/api/super-admin/users/${userId}/reset-pin`);
    },
    onSuccess: (data: any) => {
      toast({
        title: "PIN Reset Successfully",
        description: `Temporary PIN: ${data.temporaryPin}. Please provide this to the user securely.`
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reset PIN",
        variant: "destructive"
      });
    }
  });

  const impersonateMutation = useMutation({
    mutationFn: async (userId: string) => {
      return apiRequest('POST', '/api/auth/impersonate', { userId });
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Impersonation started successfully!" });
      // Refresh the page to switch to impersonated user
      window.location.reload();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to start impersonation",
        variant: "destructive"
      });
    }
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      return apiRequest('DELETE', `/api/super-admin/users/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/users'] });
      toast({ title: "Success", description: "User deleted successfully!" });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete user",
        variant: "destructive"
      });
    }
  });

  const bulkOperationMutation = useMutation({
    mutationFn: async ({ action, userIds, newRole }: { action: string; userIds: string[]; newRole?: string }) => {
      return apiRequest('POST', '/api/super-admin/users/bulk', { action, userIds, newRole });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/users'] });
      setSelectedUsers([]);
      toast({ title: "Success", description: "Bulk operation completed successfully!" });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to perform bulk operation",
        variant: "destructive"
      });
    }
  });

  // Helper functions
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === paginatedUsers.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(paginatedUsers.map((user: User) => user.id));
    }
  };

  const handleUserSelect = (userId: string) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'superAdmin':
        return 'destructive';
      case 'churchAdmin':
        return 'default';
      default:
        return 'secondary';
    }
  };

  const getStatusBadgeVariant = (isActive: boolean) => {
    return isActive ? 'default' : 'secondary';
  };

  const getChurchName = (churchId: string) => {
    const church = (churches as Church[]).find((c: Church) => c.id === churchId);
    return church?.name || 'Unknown Church';
  };

  const exportUsers = async (format: string = 'json') => {
    try {
      const response = await fetch(`/api/super-admin/users/export?format=${format}`);
      
      if (format === 'csv') {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = 'users.csv';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        const data = await response.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = 'users.json';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
      }
      
      toast({ title: "Success", description: "Users exported successfully!" });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to export users",
        variant: "destructive"
      });
    }
  };

  if (usersLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-8">
            <div className="text-muted-foreground">Loading users...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (usersError) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-8">
            <div className="text-destructive">Error loading users. Please try again.</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Member Management
          <Badge variant="outline" className="ml-2">
            {totalUsers} users
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-2 flex-1">
            {/* Search */}
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search users..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
                data-testid="input-search-users"
              />
            </div>

            {/* Filters */}
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[140px]" data-testid="select-role-filter">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="member">Members</SelectItem>
                <SelectItem value="churchAdmin">Church Admins</SelectItem>
                <SelectItem value="superAdmin">Super Admins</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[120px]" data-testid="select-status-filter">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>

            <Select value={churchFilter} onValueChange={setChurchFilter}>
              <SelectTrigger className="w-[160px]" data-testid="select-church-filter">
                <SelectValue placeholder="All Churches" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Churches</SelectItem>
                {(churches as Church[]).map((church: Church) => (
                  <SelectItem key={church.id} value={church.id}>
                    {church.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => exportUsers('csv')} data-testid="button-export-csv">
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            
            <Button variant="outline" size="sm" onClick={() => exportUsers('json')} data-testid="button-export-json">
              <Download className="h-4 w-4 mr-2" />
              Export JSON
            </Button>

            <Button size="sm" data-testid="button-add-user">
              <Plus className="h-4 w-4 mr-2" />
              Add User
            </Button>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedUsers.length > 0 && (
          <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
            <span className="text-sm text-muted-foreground">
              {selectedUsers.length} user{selectedUsers.length !== 1 ? 's' : ''} selected
            </span>
            <div className="flex gap-1 ml-4">
              <Button
                size="sm"
                variant="outline"
                onClick={() => bulkOperationMutation.mutate({ action: 'activate', userIds: selectedUsers })}
                data-testid="button-bulk-activate"
              >
                Activate
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => bulkOperationMutation.mutate({ action: 'deactivate', userIds: selectedUsers })}
                data-testid="button-bulk-deactivate"
              >
                Deactivate
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => bulkOperationMutation.mutate({ action: 'delete', userIds: selectedUsers })}
                data-testid="button-bulk-delete"
              >
                Delete
              </Button>
            </div>
          </div>
        )}

        {/* Users Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox
                    checked={selectedUsers.length === paginatedUsers.length && paginatedUsers.length > 0}
                    onCheckedChange={handleSelectAll}
                    data-testid="checkbox-select-all"
                  />
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort('fullName')}
                    className="h-auto p-0 font-semibold"
                    data-testid="button-sort-name"
                  >
                    Name
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>Email</TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort('role')}
                    className="h-auto p-0 font-semibold"
                    data-testid="button-sort-role"
                  >
                    Role
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>Church</TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort('isActive')}
                    className="h-auto p-0 font-semibold"
                    data-testid="button-sort-status"
                  >
                    Status
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort('createdAt')}
                    className="h-auto p-0 font-semibold"
                    data-testid="button-sort-created"
                  >
                    Created
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead className="w-12">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedUsers.map((user: User) => (
                <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                  <TableCell>
                    <Checkbox
                      checked={selectedUsers.includes(user.id)}
                      onCheckedChange={() => handleUserSelect(user.id)}
                      data-testid={`checkbox-user-${user.id}`}
                    />
                  </TableCell>
                  <TableCell className="font-medium" data-testid={`text-name-${user.id}`}>
                    {user.fullName}
                  </TableCell>
                  <TableCell data-testid={`text-email-${user.id}`}>
                    {user.email || '-'}
                  </TableCell>
                  <TableCell data-testid={`badge-role-${user.id}`}>
                    <Badge variant={getRoleBadgeVariant(user.role)}>
                      {user.role === 'churchAdmin' ? 'Church Admin' : 
                       user.role === 'superAdmin' ? 'Super Admin' : 'Member'}
                    </Badge>
                  </TableCell>
                  <TableCell data-testid={`text-church-${user.id}`}>
                    {user.churchId ? getChurchName(user.churchId) : '-'}
                  </TableCell>
                  <TableCell data-testid={`badge-status-${user.id}`}>
                    <Badge variant={getStatusBadgeVariant(user.isActive)}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell data-testid={`text-created-${user.id}`}>
                    {new Date(user.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" data-testid={`button-actions-${user.id}`}>
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem data-testid={`action-view-${user.id}`}>
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem data-testid={`action-edit-${user.id}`}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit User
                        </DropdownMenuItem>
                        <DropdownMenuItem data-testid={`action-role-${user.id}`}>
                          <UserCog className="h-4 w-4 mr-2" />
                          Change Role
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => resetPinMutation.mutate(user.id)}
                          data-testid={`action-reset-pin-${user.id}`}
                        >
                          <Lock className="h-4 w-4 mr-2" />
                          Reset PIN
                        </DropdownMenuItem>
                        {user.role === 'churchAdmin' && (
                          <DropdownMenuItem 
                            onClick={() => impersonateMutation.mutate(user.id)}
                            data-testid={`action-impersonate-${user.id}`}
                          >
                            <LogIn className="h-4 w-4 mr-2" />
                            Impersonate
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          onClick={() => updateUserStatusMutation.mutate({ userId: user.id, isActive: !user.isActive })}
                          data-testid={`action-toggle-status-${user.id}`}
                        >
                          {user.isActive ? 'Deactivate' : 'Activate'}
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => deleteUserMutation.mutate(user.id)}
                          className="text-destructive"
                          data-testid={`action-delete-${user.id}`}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete User
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing {startIndex + 1} to {Math.min(startIndex + pageSize, totalUsers)} of {totalUsers} users
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              data-testid="button-previous-page"
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              data-testid="button-next-page"
            >
              Next
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}