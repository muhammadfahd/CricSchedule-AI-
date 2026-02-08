
import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Tournament, Team, Venue, Match, MatchAnalysis } from '../types';
import { generateTournamentSchedule, analyzeMatchup } from '../services/geminiService';

interface DetailProps {
  tournaments: Tournament[];
  updateTournament: (t: Tournament) => void;
}

const TournamentDetail: React.FC<DetailProps> = ({ tournaments, updateTournament }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const tournament = tournaments.find(t => t.id === id);
  
  const [activeTab, setActiveTab] = useState<'teams' | 'venues' | 'schedule' | 'leaderboard'>('teams');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modals & Panels States
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [showVenueModal, setShowVenueModal] = useState(false);
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);
  
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [matchAnalysis, setMatchAnalysis] = useState<MatchAnalysis | null>(null);
  const [isLoadingAnalysis, setIsLoadingAnalysis] = useState(false);
  const [showResultModal, setShowResultModal] = useState<Match | null>(null);
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [showConfirmEdit, setShowConfirmEdit] = useState(false);

  if (!tournament) {
    return (
      <div className="p-12 text-center bg-white rounded-[2rem] border-2 border-slate-100 shadow-xl max-w-2xl mx-auto mt-20">
        <h2 className="text-3xl font-black text-slate-900 uppercase italic">Entry Not Found</h2>
        <button onClick={() => navigate('/')} className="mt-8 bg-slate-950 text-white px-8 py-3 rounded-2xl font-black uppercase text-sm">Return to HQ</button>
      </div>
    );
  }

  const handleGenerateSchedule = async () => {
    if (tournament.teams.length < 2) {
      setError("ROSTER ERROR: At least 2 teams required.");
      return;
    }
    if (tournament.venues.length < 1) {
      setError("LOGISTICS ERROR: Minimum 1 venue required.");
      return;
    }

    setIsGenerating(true);
    setError(null);
    try {
      const matches = await generateTournamentSchedule({
        tournamentName: tournament.name,
        startDate: tournament.startDate,
        endDate: tournament.endDate,
        teams: tournament.teams,
        venues: tournament.venues,
        format: tournament.format,
      });
      updateTournament({ ...tournament, matches, status: 'Scheduled' });
      setActiveTab('schedule');
    } catch (err) { 
      setError(err instanceof Error ? err.message : "AI ENGINE CRITICAL ERROR."); 
    } finally { 
      setIsGenerating(false); 
    }
  };

  const openMatchInsights = async (match: Match) => {
    setSelectedMatch(match);
    setMatchAnalysis(null);
    setIsLoadingAnalysis(true);
    try {
      const analysis = await analyzeMatchup(match, tournament.name);
      setMatchAnalysis(analysis);
    } catch (e) { 
      console.error(e); 
    } finally { 
      setIsLoadingAnalysis(false); 
    }
  };

  const saveMatchResult = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!showResultModal) return;
    const formData = new FormData(e.currentTarget);
    const updatedMatch: Match = {
      ...showResultModal,
      winnerId: formData.get('winnerId') as string,
      score1: formData.get('score1') as string,
      score2: formData.get('score2') as string,
    };
    const newMatches = tournament.matches.map(m => m.id === updatedMatch.id ? updatedMatch : m);
    updateTournament({ ...tournament, matches: newMatches });
    setShowResultModal(null);
  };

  const saveEditedMatch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingMatch) return;
    
    // We trigger the confirmation step here
    setShowConfirmEdit(true);
  };

  const handleConfirmEditSave = () => {
    if (!editingMatch) return;
    const newMatches = tournament.matches.map(m => m.id === editingMatch.id ? editingMatch : m);
    updateTournament({ ...tournament, matches: newMatches });
    setEditingMatch(null);
    setShowConfirmEdit(false);
  };

  const standings = useMemo(() => {
    const table: { [key: string]: { played: number, wins: number, losses: number, points: number, name: string } } = {};
    tournament.teams.forEach(t => { 
      table[t.name] = { played: 0, wins: 0, losses: 0, points: 0, name: t.name }; 
    });
    tournament.matches.forEach(m => {
      if (m.winnerId) {
        if (table[m.team1]) table[m.team1].played++;
        if (table[m.team2]) table[m.team2].played++;
        
        if (m.winnerId === m.team1) {
          if (table[m.team1]) { table[m.team1].wins++; table[m.team1].points += 2; }
          if (table[m.team2]) { table[m.team2].losses++; }
        } else if (m.winnerId === m.team2) {
          if (table[m.team2]) { table[m.team2].wins++; table[m.team2].points += 2; }
          if (table[m.team1]) { table[m.team1].losses++; }
        }
      }
    });
    return Object.values(table).sort((a, b) => b.points - a.points || b.wins - a.wins);
  }, [tournament]);

  const matchesByDate = useMemo(() => {
    const groups: { [date: string]: Match[] } = {};
    tournament.matches.forEach(m => {
      if (!groups[m.date]) groups[m.date] = [];
      groups[m.date].push(m);
    });
    return Object.entries(groups).sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime());
  }, [tournament.matches]);

  const saveTeam = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const team: Team = { 
      id: editingTeam?.id || `t-${Date.now()}`, 
      name: data.get('name') as string, 
      coach: data.get('coach') as string, 
      city: data.get('city') as string 
    };
    const teams = editingTeam 
      ? tournament.teams.map(t => t.id === editingTeam.id ? team : t) 
      : [...tournament.teams, team];
    updateTournament({ ...tournament, teams });
    setShowTeamModal(false);
    setEditingTeam(null);
  };

  const saveVenue = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const venue: Venue = { 
      id: editingVenue?.id || `v-${Date.now()}`, 
      name: data.get('name') as string, 
      location: data.get('location') as string, 
      capacity: parseInt(data.get('capacity') as string) || 0 
    };
    const venues = editingVenue 
      ? tournament.venues.map(v => v.id === editingVenue.id ? venue : v) 
      : [...tournament.venues, venue];
    updateTournament({ ...tournament, venues });
    setShowVenueModal(false);
    setEditingVenue(null);
  };

  return (
    <div className="space-y-10 animate-in slide-in-from-bottom-6 duration-700 pb-20">
      {/* Header */}
      <div className="bg-slate-950 rounded-[2.5rem] p-10 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-lime-400/10 rounded-full -mr-32 -mt-32 blur-3xl"></div>
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-4">
            <button onClick={() => navigate('/')} className="text-slate-400 hover:text-lime-400 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-colors mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
              HQ Dashboard
            </button>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
               <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tighter uppercase italic leading-none">{tournament.name}</h1>
               <span className={`self-start sm:self-center text-[10px] font-black tracking-widest px-3 py-1 rounded-lg border ${tournament.status === 'Draft' ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-lime-400/10 text-lime-400 border-lime-400/30'}`}>
                 {tournament.status}
               </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-slate-400 text-xs font-bold uppercase tracking-wider">
              <span className="flex items-center gap-2"><svg className="text-lime-400" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>{new Date(tournament.startDate).toLocaleDateString()}</span>
              <span className="flex items-center gap-2"><svg className="text-lime-400" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>{tournament.teams.length} Teams</span>
              <span className="flex items-center gap-2 text-white"><svg className="text-lime-400" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>{tournament.format}</span>
            </div>
          </div>
          <button disabled={isGenerating} onClick={handleGenerateSchedule} className="bg-lime-400 hover:bg-white text-slate-950 px-10 py-5 rounded-[1.5rem] font-black uppercase tracking-[0.1em] text-sm flex items-center gap-3 transition-all shadow-2xl active:scale-95">
            {isGenerating ? "Sequencing..." : "Generate Schedule"}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/10 border-2 border-red-500/30 text-red-600 px-6 py-4 rounded-2xl flex items-center gap-3">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
          <span className="font-bold text-sm uppercase italic">{error}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b-2 border-slate-100 overflow-x-auto no-scrollbar gap-2">
        {['teams', 'venues', 'schedule', 'leaderboard'].map(tabId => (
          <button 
            key={tabId} 
            onClick={() => setActiveTab(tabId as any)} 
            className={`px-10 py-5 font-black uppercase italic tracking-[0.15em] text-xs transition-all border-b-4 ${activeTab === tabId ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            {tabId.charAt(0).toUpperCase() + tabId.slice(1)}
          </button>
        ))}
      </div>

      <div className="min-h-[500px]">
        {activeTab === 'teams' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {tournament.teams.map(team => (
              <div key={team.id} className="bg-white border border-slate-100 rounded-[2rem] p-6 flex items-center gap-6 shadow-sm group relative">
                <div className="w-16 h-16 rounded-2xl bg-slate-900 flex items-center justify-center text-xl font-black text-lime-400 italic">
                  {team.name[0]}
                </div>
                <div>
                  <p className="font-black text-lg text-slate-900 leading-tight uppercase italic">{team.name}</p>
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">{team.city}</p>
                </div>
                <div className="ml-auto flex gap-2">
                  <button onClick={() => { setEditingTeam(team); setShowTeamModal(true); }} className="text-slate-300 hover:text-indigo-600 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
                  </button>
                </div>
              </div>
            ))}
            <button onClick={() => { setEditingTeam(null); setShowTeamModal(true); }} className="border-4 border-dashed border-slate-100 rounded-[2rem] p-8 flex flex-col items-center justify-center text-slate-300 hover:border-lime-400 hover:text-lime-500 transition-all">
               <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
               <span className="font-black uppercase italic text-xs mt-2">Add Team</span>
            </button>
          </div>
        )}

        {activeTab === 'venues' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {tournament.venues.map(venue => (
              <div key={venue.id} className="bg-white border border-slate-100 rounded-[2rem] p-6 flex items-center gap-6 shadow-sm group">
                <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                </div>
                <div className="flex-1">
                  <p className="font-black text-lg text-slate-900 leading-tight uppercase italic">{venue.name}</p>
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">{venue.location} • {venue.capacity.toLocaleString()}</p>
                </div>
                <button onClick={() => { setEditingVenue(venue); setShowVenueModal(true); }} className="text-slate-300 hover:text-indigo-600 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
                </button>
              </div>
            ))}
            <button onClick={() => { setEditingVenue(null); setShowVenueModal(true); }} className="border-4 border-dashed border-slate-100 rounded-[2rem] p-8 flex flex-col items-center justify-center text-slate-300 hover:border-lime-400 hover:text-lime-500 transition-all">
               <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
               <span className="font-black uppercase italic text-xs mt-2">Add Venue</span>
            </button>
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="bg-slate-950 rounded-[2.5rem] overflow-hidden shadow-2xl border border-slate-800 animate-in fade-in duration-500">
            <div className="p-8 border-b border-slate-800 bg-slate-900/50">
               <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter">Season Standings</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-900 text-slate-400 text-[10px] font-black uppercase tracking-widest">
                    <th className="px-8 py-5">Rank</th>
                    <th className="px-8 py-5">Team</th>
                    <th className="px-8 py-5 text-center">P</th>
                    <th className="px-8 py-5 text-center">W</th>
                    <th className="px-8 py-5 text-center">L</th>
                    <th className="px-8 py-5 text-right text-lime-400">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {standings.map((team, idx) => (
                    <tr key={team.name} className="hover:bg-slate-900/50 transition-colors">
                      <td className="px-8 py-6 font-black text-slate-500 italic">#{idx + 1}</td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-xs font-black text-white">{team.name[0]}</div>
                          <span className="font-black text-white uppercase italic">{team.name}</span>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-center text-slate-300 font-bold">{team.played}</td>
                      <td className="px-8 py-6 text-center text-emerald-400 font-bold">{team.wins}</td>
                      <td className="px-8 py-6 text-center text-red-400 font-bold">{team.losses}</td>
                      <td className="px-8 py-6 text-right font-black text-white text-xl tracking-tighter">{team.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'schedule' && (
          <div className="space-y-16 animate-in fade-in duration-500">
            {matchesByDate.map(([date, matches]) => (
              <div key={date} className="space-y-6">
                <div className="flex items-center gap-6">
                  <h4 className="text-lg font-black text-slate-950 uppercase italic tracking-tighter bg-lime-400 px-6 py-2 rounded-xl shadow-lg">
                    {new Date(date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                  </h4>
                  <div className="h-0.5 flex-1 bg-slate-200"></div>
                </div>
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  {matches.map(match => (
                    <div key={match.id} className="group relative bg-slate-950 rounded-[2rem] p-8 shadow-xl border border-slate-800/50 overflow-hidden cursor-pointer hover:border-lime-400 transition-colors" onClick={() => openMatchInsights(match)}>
                      {match.winnerId && <div className="absolute top-0 left-0 w-full h-1 bg-lime-400"></div>}
                      <div className="absolute top-0 right-0 px-6 py-1.5 bg-indigo-600 text-white text-[9px] font-black uppercase tracking-widest rounded-bl-2xl">
                        {match.stage}
                      </div>

                      <div className="flex flex-col sm:flex-row items-center gap-8">
                        <div className="w-full sm:w-32 border-b sm:border-b-0 sm:border-r border-slate-800 pb-6 sm:pb-0 sm:pr-8 text-center sm:text-left">
                          <p className="text-3xl font-black text-white italic tracking-tighter">{match.time}</p>
                          <p className="text-[9px] text-lime-400 uppercase font-black mt-3">{match.venue}</p>
                        </div>
                        
                        <div className="flex-1 flex items-center justify-between gap-4 w-full px-4">
                           <div className={`flex-1 text-center ${match.winnerId && match.winnerId !== match.team1 ? 'opacity-30' : ''}`}>
                             <div className="w-12 h-12 bg-slate-900 border border-slate-800 text-white rounded-xl flex items-center justify-center font-black mx-auto mb-2 group-hover:border-lime-400">{match.team1[0]}</div>
                             <p className="font-black text-[10px] text-white uppercase italic truncate">{match.team1}</p>
                           </div>
                           <div className="flex flex-col items-center">
                              <span className="text-[10px] font-black text-slate-700 italic">VS</span>
                           </div>
                           <div className={`flex-1 text-center ${match.winnerId && match.winnerId !== match.team2 ? 'opacity-30' : ''}`}>
                             <div className="w-12 h-12 bg-slate-900 border border-slate-800 text-white rounded-xl flex items-center justify-center font-black mx-auto mb-2 group-hover:border-lime-400">{match.team2[0]}</div>
                             <p className="font-black text-[10px] text-white uppercase italic truncate">{match.team2}</p>
                           </div>
                        </div>
                        
                        <div className="flex flex-col gap-2">
                          <button onClick={(e) => { e.stopPropagation(); setShowResultModal(match); }} className="px-4 py-2 bg-slate-800 hover:bg-lime-400 hover:text-slate-950 text-white text-[10px] font-black uppercase rounded-xl transition-all shadow-lg whitespace-nowrap">
                            {match.winnerId ? "Score Report" : "Record Result"}
                          </button>
                          <button onClick={(e) => { e.stopPropagation(); setEditingMatch(match); }} className="px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-slate-400 hover:text-white text-[10px] font-black uppercase rounded-xl transition-all shadow-lg whitespace-nowrap flex items-center justify-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
                            Modify
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Manual Match Edit Modal */}
      {editingMatch && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center z-[110] p-4 animate-in fade-in">
          <div className="bg-white rounded-[2.5rem] p-10 w-full max-w-lg shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-indigo-600"></div>
            <h3 className="text-2xl font-black text-slate-900 uppercase italic tracking-tighter mb-8 text-center">Modify Match Details</h3>
            <form onSubmit={saveEditedMatch} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase">Match Date</label>
                  <input 
                    type="date" 
                    value={editingMatch.date} 
                    onChange={e => setEditingMatch({...editingMatch, date: e.target.value})}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 font-bold" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase">Match Time</label>
                  <input 
                    type="text" 
                    value={editingMatch.time} 
                    onChange={e => setEditingMatch({...editingMatch, time: e.target.value})}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 font-bold" 
                    placeholder="e.g. 07:00 PM"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase">Venue</label>
                <select 
                  value={editingMatch.venue}
                  onChange={e => setEditingMatch({...editingMatch, venue: e.target.value})}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 font-bold outline-none"
                >
                  {tournament.venues.map(v => <option key={v.id} value={v.name}>{v.name}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase">Team 1</label>
                  <select 
                    value={editingMatch.team1}
                    onChange={e => setEditingMatch({...editingMatch, team1: e.target.value})}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 font-bold outline-none"
                  >
                    {tournament.teams.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase">Team 2</label>
                  <select 
                    value={editingMatch.team2}
                    onChange={e => setEditingMatch({...editingMatch, team2: e.target.value})}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 font-bold outline-none"
                  >
                    {tournament.teams.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setEditingMatch(null)} className="flex-1 px-4 py-4 border-2 border-slate-100 rounded-2xl font-black uppercase text-xs text-slate-400">Cancel</button>
                <button type="submit" className="flex-1 bg-indigo-600 text-white px-4 py-4 rounded-2xl font-black uppercase text-xs shadow-xl shadow-indigo-200">Stage Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Confirmation Modal */}
      {showConfirmEdit && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-xl flex items-center justify-center z-[120] p-4 animate-in zoom-in">
          <div className="bg-white rounded-[2.5rem] p-10 w-full max-w-sm shadow-2xl border-4 border-indigo-600 text-center">
            <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 mx-auto mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m22 10-6 6H2l6-6Z"/><path d="m2 14 6-6h14l-6 6Z"/></svg>
            </div>
            <h3 className="text-2xl font-black text-slate-900 uppercase italic tracking-tighter mb-4">Confirm Adjustments?</h3>
            <p className="text-slate-500 font-medium mb-8">You are manually overriding the generated schedule. This might impact team rest periods.</p>
            <div className="flex flex-col gap-3">
              <button onClick={handleConfirmEditSave} className="w-full bg-slate-950 text-white py-4 rounded-2xl font-black uppercase text-sm shadow-xl">Apply Changes</button>
              <button onClick={() => setShowConfirmEdit(false)} className="w-full text-slate-400 font-black uppercase text-xs py-2">Go Back</button>
            </div>
          </div>
        </div>
      )}

      {/* Team Modal */}
      {showTeamModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center z-[100] p-4 animate-in fade-in">
          <div className="bg-white rounded-[2.5rem] p-10 w-full max-w-md shadow-2xl relative">
            <h3 className="text-3xl font-black text-slate-900 mb-8 uppercase italic tracking-tighter">Team Entry</h3>
            <form onSubmit={saveTeam} className="space-y-6">
              <input name="name" defaultValue={editingTeam?.name} required placeholder="Team Name" className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold" />
              <div className="grid grid-cols-2 gap-4">
                <input name="coach" defaultValue={editingTeam?.coach} required placeholder="Coach" className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold" />
                <input name="city" defaultValue={editingTeam?.city} required placeholder="HQ City" className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold" />
              </div>
              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setShowTeamModal(false)} className="flex-1 px-4 py-4 border-2 border-slate-100 rounded-2xl font-black uppercase text-xs text-slate-400">Cancel</button>
                <button type="submit" className="flex-1 bg-slate-950 text-white px-4 py-4 rounded-2xl font-black uppercase text-xs">Confirm</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Venue Modal */}
      {showVenueModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center z-[100] p-4 animate-in fade-in">
          <div className="bg-white rounded-[2.5rem] p-10 w-full max-w-md shadow-2xl relative">
            <h3 className="text-3xl font-black text-slate-900 mb-8 uppercase italic tracking-tighter">Venue Entry</h3>
            <form onSubmit={saveVenue} className="space-y-6">
              <input name="name" defaultValue={editingVenue?.name} required placeholder="Stadium Name" className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold" />
              <input name="location" defaultValue={editingVenue?.location} required placeholder="Location" className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold" />
              <input name="capacity" type="number" defaultValue={editingVenue?.capacity} required placeholder="Capacity" className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold" />
              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setShowVenueModal(false)} className="flex-1 px-4 py-4 border-2 border-slate-100 rounded-2xl font-black uppercase text-xs text-slate-400">Cancel</button>
                <button type="submit" className="flex-1 bg-slate-950 text-white px-4 py-4 rounded-2xl font-black uppercase text-xs">Register</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Result Modal */}
      {showResultModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center z-[110] p-4 animate-in fade-in">
          <div className="bg-white rounded-[2.5rem] p-10 w-full max-w-md shadow-2xl relative">
            <h3 className="text-2xl font-black text-slate-900 uppercase italic tracking-tighter mb-8 text-center">Score Management</h3>
            <form onSubmit={saveMatchResult} className="space-y-6">
              <div className="flex justify-between gap-6">
                <div className="flex-1 space-y-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase">{showResultModal.team1}</p>
                  <input name="score1" defaultValue={showResultModal.score1} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 font-bold" placeholder="e.g. 150/4" />
                </div>
                <div className="flex-1 space-y-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase">{showResultModal.team2}</p>
                  <input name="score2" defaultValue={showResultModal.score2} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 font-bold" placeholder="e.g. 148/8" />
                </div>
              </div>
              <select name="winnerId" defaultValue={showResultModal.winnerId} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 font-bold outline-none focus:border-indigo-500">
                <option value="">Undecided / Draw</option>
                <option value={showResultModal.team1}>{showResultModal.team1}</option>
                <option value={showResultModal.team2}>{showResultModal.team2}</option>
              </select>
              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setShowResultModal(null)} className="flex-1 px-4 py-4 border-2 border-slate-100 rounded-2xl font-black uppercase text-xs text-slate-400">Discard</button>
                <button type="submit" className="flex-1 bg-slate-950 text-white px-4 py-4 rounded-2xl font-black uppercase text-xs">Commit Result</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Match Hub Sidebar */}
      {selectedMatch && (
        <div className="fixed inset-y-0 right-0 w-full sm:w-[500px] bg-slate-950 z-[120] shadow-2xl transform transition-all duration-500 animate-in slide-in-from-right overflow-y-auto">
          <div className="p-10 space-y-12">
            <button onClick={() => setSelectedMatch(null)} className="text-slate-500 hover:text-white flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              Exit Analysis
            </button>

            <div className="space-y-4">
              <span className="text-lime-400 text-[10px] font-black uppercase tracking-[0.3em] bg-lime-400/10 px-4 py-2 rounded-full border border-lime-400/20">Tactical AI Simulation</span>
              <h2 className="text-5xl font-black text-white italic tracking-tighter uppercase leading-none">
                {selectedMatch.team1} <span className="text-slate-800">VS</span> {selectedMatch.team2}
              </h2>
              <p className="text-slate-400 font-black uppercase italic text-xs tracking-widest">{selectedMatch.venue} • {selectedMatch.time}</p>
            </div>

            {isLoadingAnalysis ? (
              <div className="py-20 flex flex-col items-center justify-center space-y-8">
                <div className="w-20 h-20 border-4 border-lime-400/20 border-t-lime-400 rounded-full animate-spin shadow-2xl"></div>
                <div className="text-center">
                  <p className="text-white font-black uppercase italic tracking-widest animate-pulse">Running Neural Models...</p>
                  <p className="text-slate-500 text-[10px] mt-2 font-bold">CALCULATING WIN PROBABILITIES & PITCH IMPACT</p>
                </div>
              </div>
            ) : matchAnalysis ? (
              <div className="space-y-12 animate-in fade-in slide-in-from-bottom-6 duration-500">
                <div className="space-y-6">
                  <div className="flex justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    <span>{selectedMatch.team1}</span>
                    <span>{selectedMatch.team2}</span>
                  </div>
                  <div className="h-4 w-full bg-slate-900 rounded-full overflow-hidden flex border border-slate-800/50">
                    <div className="h-full bg-indigo-600 transition-all duration-1000 shadow-[0_0_20px_rgba(79,70,229,0.5)]" style={{ width: `${matchAnalysis.winProbability.team1}%` }}></div>
                    <div className="h-full bg-lime-400 transition-all duration-1000 shadow-[0_0_20px_rgba(163,230,53,0.5)]" style={{ width: `${matchAnalysis.winProbability.team2}%` }}></div>
                  </div>
                  <div className="flex justify-between text-4xl font-black italic tracking-tighter text-white">
                    <span className="text-indigo-500">{matchAnalysis.winProbability.team1}%</span>
                    <span className="text-lime-400">{matchAnalysis.winProbability.team2}%</span>
                  </div>
                </div>

                <div className="space-y-4">
                   <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-800 pb-2">Broadcaster Scout Report</h4>
                   <p className="text-slate-300 font-medium leading-relaxed italic">"{matchAnalysis.preview}"</p>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  {matchAnalysis.keyPlayers.map((player, i) => (
                    <div key={i} className="bg-slate-900 p-6 rounded-3xl border border-slate-800 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-8 h-8 bg-lime-400/10 rounded-bl-3xl group-hover:bg-lime-400/20 transition-colors"></div>
                      <p className="text-[9px] font-black text-lime-400 uppercase mb-2">Prime Threat</p>
                      <p className="text-white font-black italic uppercase leading-tight tracking-tight">{player}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-indigo-950/20 p-8 rounded-[2.5rem] border border-indigo-500/10">
                   <div className="flex items-center gap-3 mb-4">
                      <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
                      <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em]">Environmental Insight</h4>
                   </div>
                   <p className="text-slate-400 text-sm italic leading-relaxed">"{matchAnalysis.tacticalNote}"</p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};

export default TournamentDetail;
