
import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  
  const isActive = (path: string) => {
    if (path === '/' && (location.pathname === '/' || location.pathname === '/tournaments')) return true;
    return location.pathname.startsWith(path) && path !== '/';
  };

  const navClass = (path: string) => `
    flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
    ${isActive(path) 
      ? 'bg-lime-400 text-slate-950 shadow-lg shadow-lime-400/20 font-bold scale-[1.02]' 
      : 'text-slate-400 hover:bg-slate-800 hover:text-white'}
  `;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50/50">
      {/* Sidebar */}
      <aside className="w-full md:w-72 bg-slate-950 text-white p-6 flex flex-col gap-10 flex-shrink-0 z-20 shadow-[4px_0_24px_rgba(0,0,0,0.1)]">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-lime-400 rounded-xl shadow-lg shadow-lime-400/30 rotate-3">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a7 7 0 1 0 10 10"/></svg>
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tighter italic uppercase leading-none">CricSchedule</h1>
            <span className="text-[10px] font-bold text-lime-400 tracking-[0.3em] uppercase opacity-80">AI PRO-ELITE</span>
          </div>
        </div>

        <nav className="flex flex-col gap-3">
          <Link to="/" className={navClass('/')}>
             <svg className={isActive('/') ? 'stroke-[3]' : ''} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>
             Dashboard
          </Link>
          <Link to="/tournaments" className={navClass('/tournaments')}>
             <svg className={isActive('/tournaments') ? 'stroke-[3]' : ''} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
             Tournaments
          </Link>
          <Link to="/teams" className={navClass('/teams')}>
             <svg className={isActive('/teams') ? 'stroke-[3]' : ''} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
             Teams
          </Link>
          <Link to="/venues" className={navClass('/venues')}>
             <svg className={isActive('/venues') ? 'stroke-[3]' : ''} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
             Venues
          </Link>
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-800/50">
           <div className="flex items-center gap-4 bg-slate-900/50 p-4 rounded-2xl border border-slate-800">
             <div className="w-10 h-10 rounded-full bg-lime-400 flex items-center justify-center font-black text-xs text-slate-900 ring-4 ring-slate-800/50">AD</div>
             <div>
               <p className="text-sm font-bold text-white">Admin User</p>
               <p className="text-[10px] font-black uppercase text-lime-400 tracking-widest opacity-80">Organizer</p>
             </div>
           </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-10 overflow-y-auto">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
