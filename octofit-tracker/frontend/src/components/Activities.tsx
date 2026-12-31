import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Activity = { type: string; minutes: number; points: number };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((data) => setActivities(data.activities))
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Unable to load activities'))
      .finally(() => setLoading(false));
  }, []);

  return <CapabilityCard title="Activities" description="Track student activity minutes and points.">
    {loading && <p role="status">Loading activities...</p>}
    {!loading && error && <p role="alert">Unable to load activities: {error}</p>}
    {!loading && !error && activities.length === 0 && <p>No activities</p>}
    {!loading && !error && activities.map((activity, index) =>
      <p key={index}>{activity.type} - {activity.minutes} minutes - {activity.points} points</p>,
    )}
  </CapabilityCard>;
}
