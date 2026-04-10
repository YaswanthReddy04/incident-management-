import { Incident } from '../types';
import { Search, Filter, AlertCircle, Clock, CheckCircle2, ChevronRight, MoreVertical } from 'lucide-react';
import { cn } from '../lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { useState } from 'react';

interface IncidentListProps {
  incidents: Incident[];
  onSelectIncident: (incident: Incident) => void;
}

export default function IncidentList({ incidents, onSelectIncident }: IncidentListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredIncidents = incidents.filter(incident => {
    const matchesSearch = incident.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          incident.service.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || incident.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search incidents by title or service..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      {/* Incident Grid */}
      <div className="grid grid-cols-1 gap-4">
        {filteredIncidents.map((incident) => (
          <div
            key={incident.id}
            onClick={() => onSelectIncident(incident)}
            className="group bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all cursor-pointer flex flex-col md:flex-row md:items-center gap-6"
          >
            <div className={cn(
              "w-2 h-12 rounded-full shrink-0",
              incident.severity === 'critical' ? "bg-red-500" :
              incident.severity === 'high' ? "bg-orange-500" :
              incident.severity === 'medium' ? "bg-yellow-500" :
              "bg-green-500"
            )} />
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  INC-{incident.id.slice(-4).toUpperCase()}
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  {incident.service}
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                {incident.title}
              </h3>
              <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  {formatDistanceToNow(incident.createdAt)} ago
                </div>
                <div className="flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  {incident.severity}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className={cn(
                "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide",
                incident.status === 'open' ? "bg-blue-100 text-blue-700" :
                incident.status === 'investigating' ? "bg-purple-100 text-purple-700" :
                "bg-slate-100 text-slate-700"
              )}>
                {incident.status}
              </div>
              <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-blue-500 transition-colors" />
            </div>
          </div>
        ))}

        {filteredIncidents.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 border-dashed p-12 text-center">
            <Search className="w-12 h-12 text-slate-200 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-900">No incidents found</h3>
            <p className="text-slate-500 mt-1">Try adjusting your search or filters</p>
          </div>
        )}
      </div>
    </div>
  );
}
