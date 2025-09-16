import { AnnouncementCard } from '../AnnouncementCard';

export default function AnnouncementCardExample() {
  return (
    <AnnouncementCard
      id="1"
      title="Christmas Eve Service Schedule"
      content="Join us for our special Christmas Eve service at 7:00 PM. Childcare will be provided for children under 5. Come celebrate the birth of our Savior!"
      author="Pastor Michael"
      createdAt="2 days ago"
      priority="high"
      category="Service"
    />
  );
}