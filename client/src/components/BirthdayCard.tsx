import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Cake, Calendar } from "lucide-react";
import { format, formatDistanceToNow, isSameDay, parseISO, startOfDay, addYears, differenceInDays, addDays } from "date-fns";

type User = {
  id: string;
  fullName: string;
  email: string;
  dateOfBirth?: string;
  anniversaryDate?: string;
  spouse?: string;
};

interface BirthdayCardProps {
  birthdays: User[];
  isLoading?: boolean;
  error?: any;
  title?: string;
}

export function BirthdayCard({ birthdays, isLoading, error, title = "Upcoming Birthdays" }: BirthdayCardProps) {
  if (error) {
    return (
      <Card data-testid="card-birthdays">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cake className="w-5 h-5" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Unable to load birthday information
          </p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card data-testid="card-birthdays">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cake className="w-5 h-5" />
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

  const getBirthdayDate = (dateOfBirth: string) => {
    try {
      const birthday = parseISO(dateOfBirth);
      const today = startOfDay(new Date());
      const thisYearBirthday = startOfDay(new Date(today.getFullYear(), birthday.getMonth(), birthday.getDate()));
      
      // If this year's birthday has passed (after today), show next year's
      if (thisYearBirthday < today) {
        return addYears(thisYearBirthday, 1);
      }
      
      return thisYearBirthday;
    } catch {
      return null;
    }
  };

  const getBirthdayStatus = (dateOfBirth: string) => {
    const birthdayDate = getBirthdayDate(dateOfBirth);
    if (!birthdayDate) return { text: "Unknown", variant: "secondary" as const };
    
    const today = startOfDay(new Date());
    if (isSameDay(birthdayDate, today)) {
      return { text: "Today!", variant: "default" as const };
    }
    
    const distance = formatDistanceToNow(birthdayDate, { addSuffix: true });
    return { text: distance, variant: "outline" as const };
  };

  const getAge = (dateOfBirth: string) => {
    try {
      const birthday = parseISO(dateOfBirth);
      const today = new Date();
      let age = today.getFullYear() - birthday.getFullYear();
      const monthDiff = today.getMonth() - birthday.getMonth();
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthday.getDate())) {
        age--;
      }
      
      return age + 1; // Next birthday age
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

  // Filter to only include birthdays within the next 30 days and sort by next occurrence
  const validBirthdays = birthdays
    .filter(user => user.dateOfBirth)
    .map(user => ({
      ...user,
      nextBirthdayDate: getBirthdayDate(user.dateOfBirth!)
    }))
    .filter(user => {
      if (!user.nextBirthdayDate) return false;
      const today = startOfDay(new Date());
      const thirtyDaysFromNow = addDays(today, 30);
      return user.nextBirthdayDate >= today && user.nextBirthdayDate <= thirtyDaysFromNow;
    })
    .sort((a, b) => {
      if (!a.nextBirthdayDate || !b.nextBirthdayDate) return 0;
      return a.nextBirthdayDate.getTime() - b.nextBirthdayDate.getTime();
    });

  if (validBirthdays.length === 0) {
    return (
      <Card data-testid="card-birthdays">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cake className="w-5 h-5" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No upcoming birthdays in the next 30 days
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="card-birthdays">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Cake className="w-5 h-5" />
          {title}
          <Badge variant="secondary" className="ml-auto">
            {validBirthdays.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {validBirthdays.map((user) => {
            const status = getBirthdayStatus(user.dateOfBirth!);
            const age = getAge(user.dateOfBirth!);
            
            return (
              <div key={user.id} className="flex items-center space-x-4" data-testid={`birthday-item-${user.id}`}>
                <Avatar className="w-10 h-10">
                  <AvatarFallback>
                    {getInitials(user.fullName)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {user.fullName}
                    {age && (
                      <span className="text-muted-foreground font-normal ml-1">
                        (turning {age})
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {user.dateOfBirth && (
                      <>
                        <Calendar className="w-3 h-3 inline mr-1" />
                        {format(parseISO(user.dateOfBirth), 'MMM d')}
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