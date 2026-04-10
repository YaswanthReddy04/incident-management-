import { useState, useEffect } from 'react';
import { Play, Settings, Clock, CheckCircle2, AlertCircle, ChevronRight, Zap, GitBranch, Terminal, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { collection, onSnapshot, query, doc, updateDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Workflow } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface WorkflowListProps {
  workflows: Workflow[];
}

export default function WorkflowList({ workflows: initialWorkflows }: WorkflowListProps) {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const q = query(collection(db, 'workflows'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const defaults = [
        { id: 'wf-1', name: 'Database Failover', description: 'Promote secondary replica to primary cluster', status: 'active', steps: [] },
        { id: 'wf-2', name: 'Service Rollback', description: 'Rollback Identity Service to v2.4.0 stable', status: 'active', steps: [] },
        { id: 'wf-3', name: 'Scale Cluster', description: 'Increase node count in response to high traffic', status: 'active', steps: [] },
      ];

      if (snapshot.empty) {
        defaults.forEach(wf => setDoc(doc(db, 'workflows', wf.id), wf));
      } else {
        const wfData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          lastRun: doc.data().lastRun?.toDate(),
        })) as Workflow[];
        
        // Check if any defaults are missing or inactive and fix them
        defaults.forEach(def => {
          const existing = wfData.find(w => w.id === def.id);
          if (!existing || (existing.status === 'inactive' && def.status === 'active')) {
            setDoc(doc(db, 'workflows', def.id), def, { merge: true });
          }
        });

        setWorkflows(wfData);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const addLog = (msg: string) => {
    setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const handleRunWorkflow = async (workflow: Workflow) => {
    if (runningId) return;
    setRunningId(workflow.id);
    setLogs([]);
    setProgress(0);

    try {
      addLog(`Initializing ${workflow.name}...`);
      setProgress(10);
      await new Promise(r => setTimeout(r, 800));

      addLog("Authenticating with Kubernetes cluster...");
      setProgress(30);
      await new Promise(r => setTimeout(r, 1200));

      addLog("Fetching deployment manifests...");
      setProgress(50);
      await new Promise(r => setTimeout(r, 1000));

      if (workflow.id === 'wf-2') {
        addLog("Detected Identity Service degradation. Initiating rollback to v2.4.0...");
        setProgress(70);
        await new Promise(r => setTimeout(r, 1500));
        addLog("Re-routing traffic to stable pods...");
        
        // REAL SIDE EFFECT: Update the status page automatically
        await updateDoc(doc(db, 'system_status', 'auth'), {
          status: 'operational'
        });
        addLog("Identity Service restored to Operational status.");
      } else if (workflow.id === 'wf-1') {
        addLog("Promoting secondary DB replica in us-east-1...");
        setProgress(70);
        await new Promise(r => setTimeout(r, 1500));
        
        await updateDoc(doc(db, 'system_status', 'db'), {
          status: 'operational'
        });
        addLog("Primary DB cluster healthy.");
      } else if (workflow.id === 'wf-3') {
        addLog("Analyzing cluster load metrics...");
        setProgress(60);
        await new Promise(r => setTimeout(r, 1000));
        
        addLog("Provisioning 4 additional worker nodes in us-east-1...");
        setProgress(80);
        await new Promise(r => setTimeout(r, 2000));
        
        addLog("Nodes joined cluster. Rebalancing workloads...");
        await new Promise(r => setTimeout(r, 1000));
        addLog("Cluster capacity increased by 40%. Latency stabilizing.");
      }

      setProgress(90);
      addLog("Cleaning up temporary resources...");
      await new Promise(r => setTimeout(r, 800));

      await updateDoc(doc(db, 'workflows', workflow.id), {
        lastRun: serverTimestamp()
      });

      setProgress(100);
      addLog("Workflow completed successfully.");
      await new Promise(r => setTimeout(r, 1000));
    } catch (error) {
      addLog(`ERROR: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setTimeout(() => {
        setRunningId(null);
        setLogs([]);
        setProgress(0);
      }, 2000);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AnimatePresence>
        {runningId && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm"
          >
            <div className="bg-slate-900 w-full max-w-2xl rounded-3xl border border-slate-700 shadow-2xl overflow-hidden">
              <div className="p-6 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span className="ml-2 text-slate-400 font-mono text-sm">incidental-ops-console</span>
                </div>
                <div className="text-blue-400 font-mono text-xs animate-pulse">EXECUTING</div>
              </div>
              
              <div className="p-6 h-80 overflow-y-auto font-mono text-sm space-y-2 bg-black/50">
                {logs.map((log, i) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={i} 
                    className={cn(
                      "text-slate-300",
                      log.includes('ERROR') ? "text-red-400" : 
                      log.includes('successfully') ? "text-green-400" : ""
                    )}
                  >
                    <span className="text-slate-600 mr-2">$</span>
                    {log}
                  </motion.div>
                ))}
                <div className="h-4" />
              </div>

              <div className="p-6 bg-slate-800/50 border-t border-slate-700">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Progress</span>
                  <span className="text-xs font-bold text-blue-400">{progress}%</span>
                </div>
                <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
                  <motion.div 
                    className="h-full bg-blue-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Automated Workflows</h2>
        <button className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-xl transition-all shadow-lg shadow-blue-200 flex items-center gap-2">
          <Zap className="w-4 h-4" />
          Create Workflow
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {workflows.map((wf) => (
          <div key={wf.id} className={cn(
            "bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group relative overflow-hidden",
            runningId === wf.id && "ring-2 ring-blue-500"
          )}>
            {runningId === wf.id && (
              <div className="absolute inset-0 bg-blue-50/50 backdrop-blur-[1px] z-10 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                <p className="text-sm font-bold text-blue-700 animate-pulse">Executing Workflow...</p>
              </div>
            )}

            <div className="flex items-start justify-between mb-4">
              <div className={cn(
                "p-3 rounded-xl transition-colors",
                wf.status === 'active' ? "bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white" : "bg-slate-100 text-slate-400"
              )}>
                <GitBranch className="w-6 h-6" />
              </div>
              <div className={cn(
                "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                wf.status === 'active' ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"
              )}>
                {wf.status}
              </div>
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">{wf.name}</h3>
            <p className="text-sm text-slate-500 line-clamp-2 mb-6">{wf.description}</p>
            
            <div className="flex items-center justify-between pt-4 border-t border-slate-50">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                <Clock className="w-3.5 h-3.5" />
                {wf.lastRun ? `Last run ${wf.lastRun.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Never run'}
              </div>
              <button 
                onClick={() => handleRunWorkflow(wf)}
                disabled={wf.status !== 'active' || !!runningId}
                className={cn(
                  "p-2 rounded-lg transition-all",
                  wf.status === 'active' 
                    ? "text-blue-600 hover:bg-blue-50" 
                    : "text-slate-300 cursor-not-allowed"
                )}
              >
                <Play className="w-5 h-5 fill-current" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
