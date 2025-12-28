import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Store, Edit, Plus, AlertCircle, CheckCircle, Clock, XCircle, Ban, Trash2, User as UserIcon } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BusinessForm } from "@/components/forms/BusinessForm";
import { ProductsList } from "@/components/ProductsList";
import { EmptyState } from "@/components/EmptyState";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Business } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";

export default function MyBusinessPage({ onNavigateToProfile, onNavigateToSetup }: { onNavigateToProfile?: () => void, onNavigateToSetup: () => void }) {
  const { user } = useAuth();
  const [editingBusiness, setEditingBusiness] = useState<Business | undefined>();
  const { toast } = useToast();

  const { data: businesses = [], isLoading, refetch } = useQuery<Business[]>({
    queryKey: ['/api/my-business'],
    retry: false,
  });

  const isProfileComplete = user && user.firstName && user.lastName;

  const handleCreateClick = () => {
    if (!isProfileComplete && onNavigateToProfile) {
      toast({
        title: "Profile Incomplete",
        description: "Please set up your profile before creating a business listing.",
      });
      onNavigateToProfile();
      return;
    }
    onNavigateToSetup();
  };

  const deleteBusinessMutation = useMutation({
    mutationFn: async (businessId: string) => {
      return await apiRequest("DELETE", `/api/businesses/${businessId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/my-business'] });
      queryClient.invalidateQueries({ queryKey: ['/api/businesses'] });
      toast({
        title: "Business deleted",
        description: "Your business listing has been removed",
      });
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete business",
        variant: "destructive",
      });
    },
  });

  const handleEditClick = (business: Business) => {
    setEditingBusiness(business);
    onNavigateToSetup();
  };

  const handleDeleteClick = (businessId: string) => {
    if (window.confirm("Are you sure you want to delete this business? This action cannot be undone.")) {
      deleteBusinessMutation.mutate(businessId);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <Badge variant="secondary" className="gap-1" data-testid="badge-status-pending">
            <Clock className="h-3 w-3" />
            Pending
          </Badge>
        );
      case 'live':
        return (
          <Badge variant="default" className="gap-1 bg-green-600 hover:bg-green-700" data-testid="badge-status-live">
            <CheckCircle className="h-3 w-3" />
            Live
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="destructive" className="gap-1" data-testid="badge-status-rejected">
            <XCircle className="h-3 w-3" />
            Rejected
          </Badge>
        );
      case 'banned':
        return (
          <Badge variant="destructive" className="gap-1" data-testid="badge-status-banned">
            <Ban className="h-3 w-3" />
            Banned
          </Badge>
        );
      default:
        return <Badge variant="outline" data-testid="badge-status-draft">Draft</Badge>;
    }
  };

  const getStatusMessage = (status: string) => {
    switch (status) {
      case 'pending':
        return {
          icon: Clock,
          title: "Awaiting Admin Approval",
          description: "Your business listing has been submitted and is awaiting approval from an administrator. You can still edit your listing while it's pending.",
          variant: "default" as const,
        };
      case 'live':
        return {
          icon: CheckCircle,
          title: "Your Business is Live",
          description: "Your business listing is now visible to all users on the platform. You can update your listing details at any time.",
          variant: "default" as const,
        };
      case 'rejected':
        return {
          icon: XCircle,
          title: "Listing Rejected",
          description: "Your business listing was rejected by an administrator. Please contact support for more information. You cannot edit a rejected listing.",
          variant: "destructive" as const,
        };
      case 'banned':
        return {
          icon: Ban,
          title: "Listing Banned",
          description: "Your business listing has been banned by an administrator. Please contact support for more information. You cannot edit a banned listing.",
          variant: "destructive" as const,
        };
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full overflow-y-auto pb-20">
        <div className="p-4 border-b bg-background">
          <h1 className="text-2xl font-serif font-bold">My Businesses</h1>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <div className="animate-pulse space-y-4">
            <div className="h-32 bg-muted rounded-lg"></div>
            <div className="h-32 bg-muted rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  if (businesses.length === 0) {
    return (
      <div className="flex flex-col h-full overflow-y-auto pb-20">
        <div className="p-4 border-b bg-background">
          <h1 className="text-2xl font-serif font-bold">My Businesses</h1>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {!isProfileComplete ? (
            <EmptyState
              icon={UserIcon}
              title="Set Up Your Profile"
              description="You need to complete your profile before you can set up a business listing."
              action={{
                label: "Set Up My Profile",
                onClick: () => onNavigateToProfile?.()
              }}
            />
          ) : (
            <EmptyState
              icon={Store}
              title="No Business Listings Yet"
              description="Create a business listing to showcase your business on the campus map and connect with students."
              action={{
                label: "Create Business",
                onClick: handleCreateClick
              }}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto pb-20">
      <div className="p-4 border-b bg-background flex items-center justify-between">
        <h1 className="text-2xl font-serif font-bold">My Businesses</h1>
        <Button size="sm" onClick={handleCreateClick} data-testid="button-create-business">
          <Plus className="h-4 w-4 mr-2" />
          Create Business
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {businesses.map((business) => {
          const statusMessage = getStatusMessage(business.status);
          const canEdit = business.status !== 'rejected' && business.status !== 'banned';

          return (
            <div key={business.id}>
              {statusMessage && (
                <Alert variant={statusMessage.variant} className="mb-2" data-testid={`alert-status-${business.id}`}>
                  <statusMessage.icon className="h-4 w-4" />
                  <AlertDescription>
                    <div className="font-semibold">{statusMessage.title}</div>
                    <div className="text-sm mt-1">{statusMessage.description}</div>
                  </AlertDescription>
                </Alert>
              )}

              <Card className="p-6" data-testid={`card-business-${business.id}`}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Store className="h-6 w-6 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-xl font-semibold truncate" data-testid={`text-business-name-${business.id}`}>{business.name}</h2>
                      <p className="text-sm text-muted-foreground" data-testid={`text-business-category-${business.id}`}>{business.category}</p>
                    </div>
                  </div>
                  {getStatusBadge(business.status)}
                </div>

                <div className="space-y-3 mb-6">
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">Hours</div>
                    <div className="text-sm" data-testid={`text-business-hours-${business.id}`}>{business.hours}</div>
                  </div>

                  {business.description && (
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">Description</div>
                      <div className="text-sm" data-testid={`text-business-description-${business.id}`}>{business.description}</div>
                    </div>
                  )}

                  {business.distance && (
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">Distance</div>
                      <div className="text-sm" data-testid={`text-business-distance-${business.id}`}>{business.distance}</div>
                    </div>
                  )}

                  {business.logo && (
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">Logo URL</div>
                      <div className="text-sm break-all" data-testid={`text-business-logo-${business.id}`}>{business.logo}</div>
                    </div>
                  )}
                </div>

                <div className="mb-6 pt-4 border-t">
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold mb-3">Products & Services</h3>
                    <ProductsList businessId={business.id} />
                  </div>
                </div>

                <div className="flex gap-2 pt-4 border-t flex-wrap">
                  {canEdit ? (
                    <Button
                      onClick={() => handleEditClick(business)}
                      data-testid={`button-edit-business-${business.id}`}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  ) : (
                    <Button
                      disabled
                      variant="outline"
                      data-testid={`button-edit-business-disabled-${business.id}`}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Cannot Edit
                    </Button>
                  )}
                  <Button
                    variant="destructive"
                    onClick={() => handleDeleteClick(business.id)}
                    disabled={deleteBusinessMutation.isPending}
                    data-testid={`button-delete-business-${business.id}`}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                </div>
              </Card>
            </div>
          );
        })}
      </div>
    </div>
  );
}
