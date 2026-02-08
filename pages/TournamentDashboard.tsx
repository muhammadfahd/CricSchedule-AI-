
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tournament } from '../types';

interface DashboardProps {
  tournaments: Tournament[];
  addTournament: (t: Tournament) => void;
}

const TournamentDashboard: React.FC<DashboardProps> = ({ tournaments, addTournament }) => {
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [newTour, setNewTour] = useState({
    name: '',
    startDate: '',
    endDate: '',
    format: 'Round Robin' as const,
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const tournament: Tournament = {
      id: `tour-${Date.now()}`,
      name: newTour.name,
      startDate: newTour.startDate,
      endDate: newTour.endDate,
      format: newTour.format,
      teams: [],
      venues: [],
      matches: [],
      status: 'Draft',
    };
    addTournament(tournament);
    setShowModal(false);
    navigate(`/tournament/${tournament.id}`);
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase italic">Tournaments</h2>
          <p className="text-slate-500 font-medium mt-2">Manage your pro-league schedules and venue optimizations.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-slate-900 hover:bg-lime-500 hover:text-slate-950 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-sm flex items-center gap-3 transition-all shadow-xl shadow-slate-200 active:scale-95 group"
        >
          <svg className="group-hover:rotate-90 transition-transform" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
          Create New
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {tournaments.map(t => (
          <div 
            key={t.id} 
            className="group relative bg-white border border-slate-200 rounded-[2rem] p-8 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all cursor-pointer overflow-hidden"
            onClick={() => navigate(`/tournament/${t.id}`)}
          >
            {/* Background Decorative Element */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-lime-400/5 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700"></div>
            
            <div className="flex justify-between items-start mb-8">
              <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg border-2 ${
                t.status === 'Draft' ? 'bg-slate-50 text-slate-500 border-slate-100' : 
                t.status === 'Scheduled' ? 'bg-indigo-50 text-indigo-600 border-indigo-100' : 
                'bg-lime-50 text-lime-600 border-lime-100'
              }`}>
                {t.status}
              </span>
              <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-lime-400 group-hover:text-slate-900 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
              </div>
            </div>

            <h3 className="text-2xl font-black text-slate-900 mb-2 leading-tight uppercase italic group-hover:text-indigo-600 transition-colors">{t.name}</h3>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-8">
               {new Date(t.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} — {new Date(t.endDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </p>

            <div className="grid grid-cols-3 gap-4 bg-slate-50 rounded-2xl p-4 border border-slate-100">
              <div className="text-center">
                <p className="text-[9px] text-slate-400 uppercase font-black tracking-tighter mb-1">Teams</p>
                <p className="text-lg font-black text-slate-900 leading-none">{t.teams.length}</p>
              </div>
              <div className="text-center border-x border-slate-200">
                <p className="text-[9px] text-slate-400 uppercase font-black tracking-tighter mb-1">Matches</p>
                <p className="text-lg font-black text-slate-900 leading-none">{t.matches.length}</p>
              </div>
              <div className="text-center">
                <p className="text-[9px] text-slate-400 uppercase font-black tracking-tighter mb-1">Format</p>
                <p className="text-[10px] font-black text-slate-900 leading-none uppercase">{t.format.split(' ')[0]}</p>
              </div>
            </div>
          </div>
        ))}

        {tournaments.length === 0 && (
          <div className="col-span-full py-32 flex flex-col items-center justify-center bg-white border-4 border-dashed border-slate-100 rounded-[3rem]">
            <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center text-slate-200 mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
            </div>
            <p className="text-xl font-black text-slate-400 uppercase italic">No Active Tournaments</p>
            <p className="text-slate-400 mt-2">Start your first championship season today.</p>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] p-10 w-full max-w-md shadow-2xl animate-in zoom-in slide-in-from-bottom-8 duration-500 overflow-hidden relative">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-lime-400 to-indigo-600"></div>
            
            <h3 className="text-3xl font-black text-slate-900 mb-8 uppercase italic tracking-tighter">New Championship</h3>
            <form onSubmit={handleCreate} className="space-y-6">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-2 tracking-[0.2em]">Season Name</label>
                <input 
                  required
                  type="text" 
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 focus:bg-white focus:border-indigo-500 outline-none transition-all font-bold text-slate-900" 
                  placeholder="e.g. World Series 2025"
                  value={newTour.name}
                  onChange={e => setNewTour({...newTour, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-2 tracking-[0.2em]">Kickoff</label>
                  <input 
                    required
                    type="date" 
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 focus:bg-white focus:border-indigo-500 outline-none font-bold" 
                    value={newTour.startDate}
                    onChange={e => setNewTour({...newTour, startDate: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-2 tracking-[0.2em]">Finals</label>
                  <input 
                    required
                    type="date" 
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 focus:bg-white focus:border-indigo-500 outline-none font-bold" 
                    value={newTour.endDate}
                    onChange={e => setNewTour({...newTour, endDate: e.target.value})}
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-2 tracking-[0.2em]">Tournament Format</label>
                <div className="relative">
                  <select 
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 focus:bg-white focus:border-indigo-500 outline-none appearance-none font-bold text-slate-900"
                    value={newTour.format}
                    onChange={e => setNewTour({...newTour, format: e.target.value as any})}
                  >
                    <option value="Round Robin">Round Robin</option>
                    <option value="Knockout">Knockout</option>
                    <option value="Groups">Groups & Knockout</option>
                  </select>
                  <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                  </div>
                </div>
              </div>
              <div className="flex gap-4 pt-6">
                <button 
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-4 border-2 border-slate-100 rounded-2xl font-black uppercase tracking-widest text-xs text-slate-400 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-slate-900 text-white px-4 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-indigo-600 transition-all shadow-xl shadow-slate-200"
                >
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TournamentDashboard;
