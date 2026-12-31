import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Team = { name: string; members: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Unable to load teams'))
      .finally(() => setLoading(false));
  }, []);

  return <CapabilityCard title="Teams" description="Manage teams and members.">
    {loading && <p role="status">Loading teams...</p>}
    {!loading && error && <p role="alert">Unable to load teams: {error}</p>}
    {!loading && !error && teams.length === 0 && <p>No teams</p>}
    {!loading && !error && teams.map((team, index) => <p key={index}>{team.name}</p>)}
  </CapabilityCard>;
}
