import { EventCard } from '../EventCard';

export default function EventCardExample() {
  return (
    <EventCard
      id="1"
      title="Sunday Service"
      date="Dec 17, 2024"
      time="10:00 AM - 11:30 AM"
      location="Main Sanctuary"
      description="Join us for worship and fellowship in our weekly Sunday service with communion and special music."
      attendees={145}
      maxAttendees={200}
      category="service"
    />
  );
}