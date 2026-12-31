export type DepartmentId =
  | 'CORE'
  | 'VISION'
  | 'VOICE'
  | 'MEMORY'
  | 'DEV'
  | 'CREATIVE'
  | 'WEB'
  | 'SOCIAL'
  | 'SEO'
  | 'ADS'
  | 'BUSINESS'
  | 'DOCUMENTS'
  | 'AUTOMATION'
  | 'SECURITY'
  | 'ANALYTICS';

export type PermissionLevel = 1 | 2 | 3 | 4;

export type GraphicsMode = 'low' | 'medium' | 'high';

export type OperatingMode = 'online' | 'offline';

export type SpeechLang = 'en-IN' | 'ta-IN' | 'tanglish';

export type MemoryCategory = 'personal' | 'education' | 'creative' | 'business';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface MemoryItem {
  id: string;
  category: MemoryCategory;
  title: string;
  content: string;
  tags: string[];
  sensitive: boolean;
  updatedAt: string;
}

export interface ApprovalRequest {
  id: string;
  level: 2 | 3;
  department: DepartmentId;
  action: string;
  targetApp: string;
  sharedInfo: string;
  estimatedCost: string;
  consequences: string;
  payloadPreview: string;
  status: ApprovalStatus;
  createdAt: string;
  decidedAt?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  department: DepartmentId;
  level: PermissionLevel;
  outcome: 'executed' | 'queued' | 'approved' | 'rejected' | 'blocked';
  action: string;
  details: string;
}

export interface StructuredPlan {
  taskUnderstanding: string;
  analysis: string;
  executionPlan: string[];
  toolsRequired: string[];
  approval: string;
  execution: string;
  result: string;
  report: string;
}

export interface ChatMessage {
  id: string;
  role: 'owner' | 'thor' | 'system';
  text: string;
  department: DepartmentId;
  modelUsed: string;
  mode: OperatingMode;
  permissionLevel: PermissionLevel;
  timestamp: string;
  structured?: StructuredPlan;
  approvalId?: string;
}

export interface VisionReport {
  id: string;
  timestamp: string;
  source: 'camera' | 'upload';
  prompt: string;
  analysis: string;
  imagePreview?: string;
  mode: OperatingMode;
}

export interface DepartmentSpec {
  id: DepartmentId;
  name: string;
  shortTitle: string;
  description: string;
  status: 'Active' | 'Draft & Prep' | 'Requires External API';
  defaultLevel: PermissionLevel;
  capabilities: string[];
  dependencies: string;
  targetView: 'command' | 'departments' | 'vision' | 'memory' | 'security';
  samplePrompt: string;
}

export interface RoadmapPhase {
  phase: string;
  title: string;
  complexity: 'Low' | 'Medium' | 'High';
  status: 'Implemented in MVP' | 'Planned Next' | 'Future Expansion';
  modules: string[];
  notes: string;
}

export type AppView = 'command' | 'departments' | 'vision' | 'memory' | 'security';
