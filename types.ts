
export interface Team {
  id: string;
  name: string;
  coach: string;
  city: string;
}

export interface Venue {
  id: string;
  name: string;
  location: string;
  capacity: number;
}

export interface Match {
  id: string;
  team1: string;
  team2: string;
  date: string;
  time: string;
  venue: string;
  stage: string;
  winnerId?: string; // ID of the winning team
  score1?: string;   // e.g. "185/4 (20)"
  score2?: string;   // e.g. "182/7 (20)"
}

export interface Tournament {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  format: 'Round Robin' | 'Knockout' | 'Groups';
  teams: Team[];
  venues: Venue[];
  matches: Match[];
  status: 'Draft' | 'Scheduled' | 'Live' | 'Completed';
}

export interface ScheduleGenerationRequest {
  tournamentName: string;
  startDate: string;
  endDate: string;
  teams: Team[];
  venues: Venue[];
  format: string;
}

export interface MatchAnalysis {
  preview: string;
  keyPlayers: string[];
  winProbability: { team1: number, team2: number };
  tacticalNote: string;
}
