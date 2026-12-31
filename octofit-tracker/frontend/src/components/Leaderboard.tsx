import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Ranking = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<Ranking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then((data) => setLeaderboard(data.leaderboard))
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Unable to load leaderboard'))
      .finally(() => setLoading(false));
  }, []);

  return <CapabilityCard title="Leaderboard" description="Compare team point totals.">
    {loading && <p role="status">Loading leaderboard...</p>}
    {!loading && error && <p role="alert">Unable to load leaderboard: {error}</p>}
    {!loading && !error && leaderboard.length === 0 && <p>No leaderboard rankings or scores</p>}
    {!loading && !error && leaderboard.map((entry) =>
      <p key={entry.rank}>{entry.teamName}: {entry.totalPoints} points</p>,
    )}
  </CapabilityCard>;
}
