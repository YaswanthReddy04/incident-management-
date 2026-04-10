export type Severity = 'low' | 'medium' | 'high' | 'critical';
export type Status = 'open' | 'investigating' | 'resolved';

export interface Incident {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  status: Status;
  service: string;
  assignee?: string;
  createdAt: Date;
  updatedAt?: Date;
  authorId?: string;
  authorName?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  userId: string;
  userName: string;
  createdAt: Date;
  incidentId?: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'inactive';
  lastRun?: Date;
  steps: any[];
}

export interface SystemStatus {
  name: string;
  status: 'operational' | 'degraded' | 'outage';
}
