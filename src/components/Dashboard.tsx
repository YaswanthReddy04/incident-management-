import { Incident } from '../types';
import { LayoutDashboard, AlertTriangle, Clock, CheckCircle2, MoreVertical, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';
import { formatDistanceToNow } from 'date-fns';

interface DashboardProps {
  incidents: Incident[];
  onSelectIncident: (incident: Incident) => void;
  onViewAll: () => void;
}

export default function Dashboard({ incidents, onSelectIncident, onViewAll }: DashboardProps) {
  const stats = [
    { label: 'Total Incidents', value: incidents.length, icon: LayoutDashboard, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Open Incidents', value: incidents.filter(i => i.status === 'open').length, icon: AlertTriangle, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Critical Open', value: incidents.filter(i => i.status === 'open' && i.severity === 'critical').length, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Avg MTTR', value: '55.9h', icon: Clock, color: 'text-green-600', bg: 'bg-green-50' },
  ];

  const activeIncidents = incidents.filter(i => i.status !== 'resolved').slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4">
            <div className={cn("p-3 rounded-xl", stat.bg)}>
              <stat.icon className={cn("w-6 h-6", stat.color)} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">{stat.label}</p>
              <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Active Incidents Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Active Incidents</h2>
          <button 
            onClick={onViewAll}
            className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            View all <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-semibold">
                <th className="px-6 py-3">ID</th>
                <th className="px-6 py-3">Title</th>
                <th className="px-6 py-3">Severity</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Service</th>
                <th className="px-6 py-3">Age</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeIncidents.map((incident) => (
                <tr 
                  key={incident.id} 
                  onClick={() => onSelectIncident(incident)}
                  className="hover:bg-slate-50 cursor-pointer transition-colors group"
                >
                  <td className="px-6 py-4 text-sm font-bold text-slate-900">INC-{incident.id.slice(-4).toUpperCase()}</td>
                  <td className="px-6 py-4 text-sm text-slate-600 group-hover:text-blue-600 transition-colors">{incident.title}</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide",
                      incident.severity === 'critical' ? "bg-red-100 text-red-700" :
                      incident.severity === 'high' ? "bg-orange-100 text-orange-700" :
                      incident.severity === 'medium' ? "bg-yellow-100 text-yellow-700" :
                      "bg-green-100 text-green-700"
                    )}>
                      {incident.severity}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide",
                      incident.status === 'open' ? "bg-blue-100 text-blue-700" :
                      incident.status === 'investigating' ? "bg-purple-100 text-purple-700" :
                      "bg-slate-100 text-slate-700"
                    )}>
                      {incident.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500">{incident.service}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">
                    {formatDistanceToNow(incident.createdAt)} ago
                  </td>
                </tr>
              ))}
              {activeIncidents.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3 opacity-20" />
                    <p className="font-medium">All systems operational</p>
                    <p className="text-sm">No active incidents found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
