import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Heart, Calendar } from "lucide-react";
import { format, formatDistanceToNow, isSameDay, parseISO, startOfDay, addYears, differenceInDays, addDays } from "date-fns";

type User = {
  id: string;
  fullName: string;
  email: string;
  dateOfBirth?: string;
  anniversaryDate?: string;
  spouse?: string;
};

interface AnniversaryCardProps {
  anniversaries: User[];
  isLoading?: boolean;
  error?: any;
  title?: string;
}

export function AnniversaryCard({ anniversaries, isLoading, error, title = "Upcoming Anniversaries" }: AnniversaryCardProps) {
  if (error) {
    return (
      <Card data-testid="card-anniversaries">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Unable to load anniversary information
          </p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card data-testid="card-anniversaries">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <div className="w-10 h-10 rounded-full bg-muted animate-pulse" />
                <div className="space-y-1 flex-1">
                  <div className="h-4 bg-muted animate-pulse rounded" />
                  <div className="h-3 bg-muted animate-pulse rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const getAnniversaryDate = (anniversaryDate: string) => {
    try {
      const anniversary = parseISO(anniversaryDate);
      const today = startOfDay(new Date());
      const thisYearAnniversary = startOfDay(new Date(today.getFullYear(), anniversary.getMonth(), anniversary.getDate()));
      
      // If this year's anniversary has passed (after today), show next year's
      if (thisYearAnniversary < today) {
        return addYears(thisYearAnniversary, 1);
      }
      
      return thisYearAnniversary;
    } catch {
      return null;
    }
  };

  const getAnniversaryStatus = (anniversaryDate: string) => {
    const annivDate = getAnniversaryDate(anniversaryDate);
    if (!annivDate) return { text: "Unknown", variant: "secondary" as const };
    
    const today = startOfDay(new Date());
    if (isSameDay(annivDate, today)) {
      return { text: "Today!", variant: "default" as const };
    }
    
    const distance = formatDistanceToNow(annivDate, { addSuffix: true });
    return { text: distance, variant: "outline" as const };
  };

  const getYearsMarried = (anniversaryDate: string) => {
    try {
      const anniversary = parseISO(anniversaryDate);
      const today = new Date();
      let years = today.getFullYear() - anniversary.getFullYear();
      const monthDiff = today.getMonth() - anniversary.getMonth();
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < anniversary.getDate())) {
        years--;
      }
      
      return years + 1; // Next anniversary year
    } catch {
      return null;
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n.charAt(0))
      .join('')
      .toUpperCase();
  };

  // Filter to only include anniversaries within the next 30 days and sort by next occurrence
  const validAnniversaries = anniversaries
    .filter(user => user.anniversaryDate)
    .map(user => ({
      ...user,
      nextAnniversaryDate: getAnniversaryDate(user.anniversaryDate!)
    }))
    .filter(user => {
      if (!user.nextAnniversaryDate) return false;
      const today = startOfDay(new Date());
      const thirtyDaysFromNow = addDays(today, 30);
      return user.nextAnniversaryDate >= today && user.nextAnniversaryDate <= thirtyDaysFromNow;
    })
    .sort((a, b) => {
      if (!a.nextAnniversaryDate || !b.nextAnniversaryDate) return 0;
      return a.nextAnniversaryDate.getTime() - b.nextAnniversaryDate.getTime();
    });

  if (validAnniversaries.length === 0) {
    return (
      <Card data-testid="card-anniversaries">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No upcoming anniversaries in the next 30 days
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="card-anniversaries">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Heart className="w-5 h-5" />
          {title}
          <Badge variant="secondary" className="ml-auto">
            {validAnniversaries.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {validAnniversaries.map((user) => {
            const status = getAnniversaryStatus(user.anniversaryDate!);
            const years = getYearsMarried(user.anniversaryDate!);
            
            return (
              <div key={user.id} className="flex items-center space-x-4" data-testid={`anniversary-item-${user.id}`}>
                <Avatar className="w-10 h-10">
                  <AvatarFallback>
                    {getInitials(user.fullName)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {user.fullName}
                    {user.spouse && (
                      <span className="text-muted-foreground font-normal ml-1">
                        & {user.spouse}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {user.anniversaryDate && (
                      <>
                        <Calendar className="w-3 h-3 inline mr-1" />
                        {format(parseISO(user.anniversaryDate), 'MMM d')}
                        {years && (
                          <span className="ml-2">
                            ({years} {years === 1 ? 'year' : 'years'})
                          </span>
                        )}
                      </>
                    )}
                  </p>
                </div>
                <Badge variant={status.variant} className="text-xs">
                  {status.text}
                </Badge>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}