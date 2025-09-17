import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageCircle, Plus } from "lucide-react";
import { Link } from "wouter";

export default function Announcements() {
  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <MessageCircle className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold font-display">Announcements</h1>
        </div>
        <Button asChild data-testid="button-create-announcement">
          <Link href="/events">
            <Plus className="w-4 h-4 mr-2" />
            Create Announcement
          </Link>
        </Button>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Church Announcements</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            This section will display all church announcements and updates. 
            Currently being developed.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}