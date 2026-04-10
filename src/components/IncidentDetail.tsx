import { useState, useEffect } from 'react';
import { X, Clock, AlertTriangle, CheckCircle2, MessageSquare, Shield, Activity, ChevronRight, Share2, MoreHorizontal, User, Calendar, MapPin, ExternalLink, Image as ImageIcon, Loader2, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { doc, updateDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Incident } from '../types';

interface IncidentDetailProps {
  incident: Incident;
  onClose: () => void;
}

const SERVICE_MAP: Record<string, string> = {
  'Core Database': 'db',
  'API Gateway': 'api',
  'Identity Service': 'auth',
  'Service Mesh': 'mesh'
};

export default function IncidentDetail({ incident, onClose }: IncidentDetailProps) {
  const [isResolving, setIsResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);

  const handleResolve = async () => {
    setIsResolving(true);
    setResolveError(null);
    try {
      // 1. Check associated service status
      const serviceId = SERVICE_MAP[incident.service];
      if (serviceId) {
        const serviceDoc = await getDoc(doc(db, 'system_status', serviceId));
        if (serviceDoc.exists()) {
          const serviceData = serviceDoc.data();
          if (serviceData.status !== 'operational') {
            setResolveError(`Cannot resolve incident: Service '${incident.service}' is still reporting a ${serviceData.status}. Fix the service status first.`);
            setIsResolving(false);
            return;
          }
        }
      }

      // 2. Resolve the incident
      const incidentRef = doc(db, 'incidents', incident.id);
      await updateDoc(incidentRef, {
        status: 'resolved',
        updatedAt: serverTimestamp(),
        resolvedAt: serverTimestamp()
      });
      // Optionally close the detail view after resolution
      setTimeout(onClose, 500);
    } catch (error) {
      console.error("Error resolving incident:", error);
      setResolveError("Failed to resolve incident. Please try again.");
    } finally {
      setIsResolving(false);
    }
  };
  const timeline = [
    { time: '10:45 AM', event: 'Incident detected by monitoring system', type: 'system' },
    { time: '10:47 AM', event: 'Automated alert sent to on-call engineer', type: 'alert' },
    { time: '10:52 AM', event: 'Investigation started by SRE team', type: 'user' },
    { time: '11:05 AM', event: 'Root cause identified: Database connection pool exhaustion', type: 'update' },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="fixed inset-y-0 right-0 w-full max-w-2xl bg-white shadow-2xl z-50 flex flex-col border-l border-slate-200"
    >
      {/* Header */}
      <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className={cn(
            "p-2 rounded-lg",
            incident.severity === 'critical' ? "bg-red-100 text-red-600" :
            incident.severity === 'high' ? "bg-orange-100 text-orange-600" :
            incident.severity === 'medium' ? "bg-yellow-100 text-yellow-600" :
            "bg-green-100 text-green-600"
          )}>
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 leading-tight">INC-{incident.id.slice(-4).toUpperCase()}</h2>
            <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">{incident.service}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all">
            <Share2 className="w-5 h-5" />
          </button>
          <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all">
            <MoreHorizontal className="w-5 h-5" />
          </button>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-8 space-y-8">
        {/* Title & Description */}
        <section className="space-y-4">
          <h1 className="text-2xl font-bold text-slate-900 leading-tight">{incident.title}</h1>
          <p className="text-slate-600 leading-relaxed text-lg">
            {incident.description || "No detailed description provided for this incident."}
          </p>
        </section>

        {/* Status Badges */}
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full text-sm font-bold text-slate-700">
            <Activity className="w-4 h-4" />
            {incident.status.toUpperCase()}
          </div>
          <div className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-bold",
            incident.severity === 'critical' ? "bg-red-100 text-red-700" :
            incident.severity === 'high' ? "bg-orange-100 text-orange-700" :
            incident.severity === 'medium' ? "bg-yellow-100 text-yellow-700" :
            "bg-green-100 text-green-700"
          )}>
            <Shield className="w-4 h-4" />
            {incident.severity.toUpperCase()}
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 rounded-full text-sm font-bold text-blue-700">
            <Clock className="w-4 h-4" />
            {format(incident.createdAt, 'MMM d, h:mm a')}
          </div>
        </div>

        {/* Image Section (Requested Feature) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-blue-500" />
              Evidence & Screenshots
            </h3>
            <button className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
              Add Evidence <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4">
            <div className="relative group rounded-2xl overflow-hidden border border-slate-200 shadow-sm aspect-video bg-slate-100">
              <img 
                src={`https://picsum.photos/seed/${incident.id}/1200/800`} 
                alt="Incident Evidence" 
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-6">
                <div className="text-white">
                  <p className="font-bold text-lg">System Dashboard Screenshot</p>
                  <p className="text-sm text-white/80">Captured automatically at detection time</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Timeline */}
        <section className="space-y-6">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-500" />
            Incident Timeline
          </h3>
          <div className="space-y-6 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
            {timeline.map((item, i) => (
              <div key={i} className="flex gap-6 relative">
                <div className={cn(
                  "w-6 h-6 rounded-full border-4 border-white shadow-sm shrink-0 z-10",
                  item.type === 'system' ? "bg-blue-500" :
                  item.type === 'alert' ? "bg-red-500" :
                  item.type === 'user' ? "bg-purple-500" :
                  "bg-green-500"
                )} />
                <div className="flex-1 pt-0.5">
                  <p className="text-sm font-bold text-slate-900">{item.event}</p>
                  <p className="text-xs font-medium text-slate-500 mt-1 uppercase tracking-wider">{item.time}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Details Grid */}
        <section className="grid grid-cols-2 gap-6 pt-6 border-t border-slate-100">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Reported By</p>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-[10px] font-bold text-blue-700">JD</div>
              <p className="text-sm font-bold text-slate-900">John Doe</p>
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Assigned To</p>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center text-[10px] font-bold text-purple-700">AS</div>
              <p className="text-sm font-bold text-slate-900">Alice Smith</p>
            </div>
          </div>
        </section>
      </div>

      {/* Footer Actions */}
      <div className="p-8 border-t border-slate-100 bg-slate-50/50 flex flex-col gap-4">
        {resolveError && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 text-sm text-red-700 font-medium"
          >
            <AlertCircle className="w-5 h-5 shrink-0" />
            {resolveError}
          </motion.div>
        )}
        <div className="flex gap-4">
          {incident.status !== 'resolved' ? (
            <button 
              onClick={handleResolve}
              disabled={isResolving}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-lg shadow-blue-200 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isResolving ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
              Resolve Incident
            </button>
          ) : (
            <div className="flex-1 bg-green-50 text-green-700 font-bold py-3 px-6 rounded-xl border border-green-100 flex items-center justify-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              Incident Resolved
            </div>
          )}
          <button className="flex-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2">
            <MessageSquare className="w-5 h-5" />
            Open War Room
          </button>
        </div>
      </div>
    </motion.div>
  );
}
