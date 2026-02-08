
import React, { useState } from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import TournamentDashboard from './pages/TournamentDashboard';
import TournamentDetail from './pages/TournamentDetail';
import { Tournament, Team, Venue } from './types';

// Initial Mock Data
const INITIAL_TEAMS: Team[] = [
  { id: 't1', name: 'Mumbai Indians', coach: 'M. Jayawardene', city: 'Mumbai' },
  { id: 't2', name: 'Chennai Super Kings', coach: 'S. Fleming', city: 'Chennai' },
  { id: 't3', name: 'Royal Challengers Bangalore', coach: 'A. Flower', city: 'Bangalore' },
  { id: 't4', name: 'Kolkata Knight Riders', coach: 'C. Pandit', city: 'Kolkata' },
  { id: 't5', name: 'Gujarat Titans', coach: 'A. Nehra', city: 'Ahmedabad' },
  { id: 't6', name: 'Delhi Capitals', coach: 'R. Ponting', city: 'Delhi' },
  { id: 't7', name: 'Rajasthan Royals', coach: 'K. Sangakkara', city: 'Jaipur' },
  { id: 't8', name: 'Lucknow Super Giants', coach: 'J. Langer', city: 'Lucknow' },
];

const INITIAL_VENUES: Venue[] = [
  { id: 'v1', name: 'Wankhede Stadium', location: 'Mumbai', capacity: 33000 },
  { id: 'v2', name: 'M. Chinnaswamy Stadium', location: 'Bangalore', capacity: 40000 },
  { id: 'v3', name: 'Narendra Modi Stadium', location: 'Ahmedabad', capacity: 132000 },
];

const INITIAL_TOURNAMENTS: Tournament[] = [
  {
    id: 'tour-1',
    name: 'Premier League 2024',
    startDate: '2024-06-01',
    endDate: '2024-06-30',
    format: 'Round Robin',
    teams: INITIAL_TEAMS,
    venues: INITIAL_VENUES,
    matches: [],
    status: 'Draft',
  }
];

const App: React.FC = () => {
  const [tournaments, setTournaments] = useState<Tournament[]>(INITIAL_TOURNAMENTS);

  const updateTournament = (updated: Tournament) => {
    setTournaments(prev => prev.map(t => t.id === updated.id ? updated : t));
  };

  const addTournament = (newTour: Tournament) => {
    setTournaments(prev => [...prev, newTour]);
  };

  // Helper to extract unique global items for the placeholder pages
  // Fix: Explicitly type as Team[] to prevent "unknown" property access errors in JSX
  const allGlobalTeams: Team[] = Array.from(new Set(tournaments.flatMap(t => t.teams)));
  // Fix: Explicitly type as Venue[] to prevent "unknown" property access errors in JSX
  const allGlobalVenues: Venue[] = Array.from(new Set(tournaments.flatMap(t => t.venues)));

  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<TournamentDashboard tournaments={tournaments} addTournament={addTournament} />} />
          <Route path="/tournaments" element={<TournamentDashboard tournaments={tournaments} addTournament={addTournament} />} />
          <Route 
            path="/tournament/:id" 
            element={<TournamentDetail tournaments={tournaments} updateTournament={updateTournament} />} 
          />
          <Route path="/teams" element={
            <div className="space-y-6">
              <h2 className="text-3xl font-bold">Global Teams Directory</h2>
              <p className="text-slate-500">List of all teams participating in your tournaments.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {allGlobalTeams.map(team => (
                  <div key={team.id} className="bg-white border rounded-xl p-4 flex items-center gap-4 shadow-sm">
                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-xl font-bold text-emerald-600">
                      {team.name[0]}
                    </div>
                    <div>
                      <p className="font-bold">{team.name}</p>
                      <p className="text-xs text-slate-500">{team.city} • Coach {team.coach}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          } />
          <Route path="/venues" element={
            <div className="space-y-6">
              <h2 className="text-3xl font-bold">Global Venues Directory</h2>
              <p className="text-slate-500">List of all venues available for tournaments.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {allGlobalVenues.map(venue => (
                  <div key={venue.id} className="bg-white border rounded-xl p-4 flex items-center gap-4 shadow-sm">
                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-xl font-bold text-emerald-600">
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                    </div>
                    <div>
                      <p className="font-bold">{venue.name}</p>
                      <p className="text-xs text-slate-500">{venue.location} • Cap: {venue.capacity.toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          } />
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;
