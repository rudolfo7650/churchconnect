import { PrayerRequestCard } from '../PrayerRequestCard';

export default function PrayerRequestCardExample() {
  return (
    <PrayerRequestCard
      id="1"
      title="Healing for my mother"
      description="Please pray for my mother who is recovering from surgery. Pray for quick healing and strength during this difficult time."
      author="Mary K."
      createdAt="3 hours ago"
      prayerCount={24}
      category="health"
    />
  );
}