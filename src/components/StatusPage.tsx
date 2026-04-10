import { useState, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Clock, Server, Globe, Database, ShieldCheck, ChevronRight, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { collection, onSnapshot, query, doc, updateDoc, setDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';

interface ServiceStatus {
  id: string;
  name: string;
  status: 'operational' | 'degraded' | 'outage';
  uptime: string;
}

export default function StatusPage() {
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [loading, setLoading] = useState(true);

  // Check if current user is admin (for demo purposes)
  const isAdmin = auth.currentUser?.email === "saisatyavavi@gmail.com";

  useEffect(() => {
    const q = query(collection(db, 'system_status'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (snapshot.empty) {
        // Initialize default services if collection is empty
        const defaults = [
          { id: 'api', name: 'API Gateway', status: 'operational', uptime: '99.99%' },
          { id: 'auth', name: 'Identity Service', status: 'operational', uptime: '100%' },
          { id: 'db', name: 'Core Database', status: 'operational', uptime: '99.95%' },
          { id: 'mesh', name: 'Service Mesh', status: 'operational', uptime: '99.98%' },
        ];
        defaults.forEach(s => setDoc(doc(db, 'system_status', s.id), s));
      } else {
        const serviceData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as ServiceStatus[];
        setServices(serviceData);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const toggleStatus = async (service: ServiceStatus) => {
    if (!isAdmin) return;
    const nextStatus: Record<string, 'operational' | 'degraded' | 'outage'> = {
      'operational': 'degraded',
      'degraded': 'outage',
      'outage': 'operational'
    };
    
    try {
      await updateDoc(doc(db, 'system_status', service.id), {
        status: nextStatus[service.status]
      });
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };

  const getIcon = (name: string) => {
    if (name.includes('API')) return Globe;
    if (name.includes('Identity')) return ShieldCheck;
    if (name.includes('Database')) return Database;
    return Server;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  const overallStatus = services.every(s => s.status === 'operational') ? 'operational' : 
                        services.some(s => s.status === 'outage') ? 'outage' : 'degraded';

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className={cn(
        "p-8 rounded-3xl flex items-center gap-6 shadow-sm border transition-colors",
        overallStatus === 'operational' ? "bg-green-50 border-green-200" :
        overallStatus === 'outage' ? "bg-red-50 border-red-200" :
        "bg-yellow-50 border-yellow-200"
      )}>
        <div className={cn(
          "p-4 rounded-2xl text-white shadow-lg",
          overallStatus === 'operational' ? "bg-green-500 shadow-green-200" :
          overallStatus === 'outage' ? "bg-red-500 shadow-red-200" :
          "bg-yellow-500 shadow-yellow-200"
        )}>
          {overallStatus === 'operational' ? <CheckCircle2 className="w-10 h-10" /> :
           overallStatus === 'outage' ? <XCircle className="w-10 h-10" /> :
           <AlertTriangle className="w-10 h-10" />}
        </div>
        <div>
          <h2 className={cn(
            "text-2xl font-bold",
            overallStatus === 'operational' ? "text-green-900" :
            overallStatus === 'outage' ? "text-red-900" :
            "text-yellow-900"
          )}>
            {overallStatus === 'operational' ? "All Systems Operational" :
             overallStatus === 'outage' ? "Major System Outage" :
             "Partial System Degradation"}
          </h2>
          <p className={cn(
            "font-medium",
            overallStatus === 'operational' ? "text-green-700" :
            overallStatus === 'outage' ? "text-red-700" :
            "text-yellow-700"
          )}>
            Last updated just now • {isAdmin ? "Click services to toggle status (Admin)" : "Monitoring active"}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-900">Service Status</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {services.map((service) => {
            const Icon = getIcon(service.name);
            return (
              <div 
                key={service.id} 
                onClick={() => toggleStatus(service)}
                className={cn(
                  "px-8 py-6 flex items-center justify-between transition-colors",
                  isAdmin ? "hover:bg-slate-50 cursor-pointer" : ""
                )}
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-slate-100 rounded-xl text-slate-500">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">{service.name}</p>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Uptime: {service.uptime}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn(
                    "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide",
                    service.status === 'operational' ? "bg-green-100 text-green-700" :
                    service.status === 'outage' ? "bg-red-100 text-red-700" :
                    "bg-yellow-100 text-yellow-700"
                  )}>
                    {service.status}
                  </span>
                  {isAdmin && <ChevronRight className="w-5 h-5 text-slate-300" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
