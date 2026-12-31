import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw httpError(400, 'Activity input is required');
  const { userId, teamId, type, minutes } = input;
  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || typeof type !== 'string'
    || !mongoose.Types.ObjectId.isValid(userId)
    || !mongoose.Types.ObjectId.isValid(teamId)
  ) {
    throw httpError(400, 'Valid userId and teamId are required');
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw httpError(400, 'Minutes must be a positive number');
  }
  const [user, team] = await Promise.all([
    User.findById(userId),
    Team.findById(teamId),
  ]);
  if (!user || !team) throw httpError(404, 'User or team not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input) || typeof input.name !== 'string' || !input.name.trim()) {
    throw httpError(400, 'Team name is required');
  }
  if (typeof input.mascot !== 'string' || !input.mascot.trim()) {
    throw httpError(400, 'Team mascot is required');
  }
  const members = Array.isArray(input.members)
    ? input.members.filter((member): member is string => typeof member === 'string' && mongoose.Types.ObjectId.isValid(member))
    : [];

  return Team.create({
    name: input.name.trim(),
    mascot: input.mascot.trim(),
    members,
  });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teamIds = totals.map((total) => total._id);
  const teams = await Team.find({ _id: { $in: teamIds } }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return totals
    .map((total) => ({
      teamName: teamNames.get(total._id.toString()) ?? 'Unknown team',
      totalPoints: total.totalPoints,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw httpError(404, 'User not found');

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const activityFocus = recentActivity?.type === 'strength'
    ? 'strength'
    : recentActivity?.type === 'run' || recentActivity?.type === 'cycle'
      ? 'endurance'
      : user.fitnessGoal;
  const desiredFocus = activityFocus || user.fitnessGoal;

  const workouts = await Workout.find().lean();
  const matching = workouts.find((workout) => workout.focus === desiredFocus);
  const fallback = matching ?? workouts[0];
  if (!fallback) return [];

  const reason = recentActivity
    ? `Recommended for ${recentActivity.type} activity and the ${desiredFocus} goal.`
    : `Recommended for the ${desiredFocus} goal.`;

  return [{ ...fallback, reason }];
}

export { User };
