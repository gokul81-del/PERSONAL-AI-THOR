import type { MemoryItem, MemoryCategory, ApprovalRequest, AuditEntry } from './types';
import { detectSensitiveSecret } from './permissions';

export const INITIAL_MEMORIES: MemoryItem[] = [
  {
    id: 'mem-owner-core',
    category: 'personal',
    title: 'Owner Identity & Location',
    content: 'Gokul is the owner and primary operator of THOR, based in Vadachennai, Tamil Nadu, India.',
    tags: ['owner', 'vadachennai', 'chennai', 'identity'],
    sensitive: false,
    updatedAt: '2026-12-30',
  },
  {
    id: 'mem-owner-lang',
    category: 'personal',
    title: 'Language Preference',
    content: 'Primary language is Tamil, secondary is English. Preferred communication style is natural Tamil-English Tanglish.',
    tags: ['tamil', 'english', 'tanglish', 'communication'],
    sensitive: false,
    updatedAt: '2026-12-30',
  },
  {
    id: 'mem-owner-family',
    category: 'personal',
    title: 'Family Context',
    content: 'Mother: Kowsalaay. Father: Muthu. Sister: Jeevitha. Keep family details strictly private and never share externally without authorization.',
    tags: ['family', 'private'],
    sensitive: true,
    updatedAt: '2026-12-30',
  },
  {
    id: 'mem-owner-interest',
    category: 'personal',
    title: 'Personal Interest',
    content: 'Gokul loves dogs.',
    tags: ['dogs', 'interests'],
    sensitive: false,
    updatedAt: '2026-12-30',
  },
  {
    id: 'mem-edu-amet',
    category: 'education',
    title: 'Degree & University',
    content: 'B.Sc Artificial Intelligence and Data Science at AMET University.',
    tags: ['amet', 'ai', 'data science', 'education'],
    sensitive: false,
    updatedAt: '2026-12-30',
  },
  {
    id: 'mem-creative-film',
    category: 'creative',
    title: 'Primary Creative Ambition',
    content: 'Become a film director. Passionate about cinema, filmmaking, storytelling, editing, cinematography, music, and visual design.',
    tags: ['filmmaking', 'cinema', 'director', 'editing', 'cinematography'],
    sensitive: false,
    updatedAt: '2026-12-30',
  },
  {
    id: 'mem-biz-it',
    category: 'business',
    title: 'Technical & Company Vision',
    content: 'Become an AI developer and software creator, and build an independent IT company delivering AI, web, 3D, and automation solutions.',
    tags: ['it company', 'startup', 'ai developer', 'automation', '3d'],
    sensitive: false,
    updatedAt: '2026-12-30',
  },
];

export const INITIAL_APPROVALS: ApprovalRequest[] = [
  {
    id: 'apr-demo-wa',
    level: 2,
    department: 'BUSINESS',
    action: 'Send WhatsApp reply to prospective web client',
    targetApp: 'WhatsApp Business API (Not Connected — Draft Preview)',
    sharedInfo: 'Project discovery availability, portfolio link, and ballpark timeline',
    estimatedCost: 'INR 0 (free reply window)',
    consequences: 'Message will be delivered externally once WhatsApp Business API is connected and Gokul explicitly approves.',
    payloadPreview:
      'Vanakkam! Thanks for reaching out about the company website & 3D showcase. I can share a tailored proposal and timeline after a quick 15-minute discovery call tomorrow. Shall we lock 4:00 PM IST?',
    status: 'pending',
    createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
  },
  {
    id: 'apr-demo-ads',
    level: 3,
    department: 'ADS',
    action: 'Approve test Google Ads daily search budget',
    targetApp: 'Google Ads Manager (Requires OAuth & Billing Connection)',
    sharedInfo: 'Search keywords for Chennai web/AI development services, ad copy draft',
    estimatedCost: 'INR 500 / day (INR 3,500 / week ceiling)',
    consequences: 'Real money would be spent only if connected to a live Google Ads account and explicitly approved.',
    payloadPreview: 'Campaign: Chennai AI & Web Studio Search | Target CTR: 4.5% | Daily Cap: INR 500 | Pause Rule: Auto-hold at INR 3,500 total.',
    status: 'pending',
    createdAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
  },
];

export const INITIAL_AUDIT_LOGS: AuditEntry[] = [
  {
    id: 'aud-1',
    timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    department: 'CORE',
    level: 1,
    outcome: 'executed',
    action: 'Initialized Project THOR MVP',
    details: 'Loaded owner context (Gokul), 15 department modules, and Level 1–4 permission engine.',
  },
  {
    id: 'aud-2',
    timestamp: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
    department: 'ADS',
    level: 3,
    outcome: 'queued',
    action: 'Queued Google Ads budget draft',
    details: 'Held INR 500/day test budget in Owner Approval Queue pending financial confirmation.',
  },
  {
    id: 'aud-3',
    timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    department: 'BUSINESS',
    level: 2,
    outcome: 'queued',
    action: 'Queued WhatsApp client reply draft',
    details: 'Prepared Tanglish/English response draft for owner review before sending.',
  },
];

export interface ValidateMemoryResult {
  valid: boolean;
  error?: string;
}

export function validateNewMemory(input: {
  title: string;
  content: string;
  category: MemoryCategory;
}): ValidateMemoryResult {
  if (!input.title.trim() || input.title.trim().length < 2) {
    return { valid: false, error: 'Please enter a short memory title.' };
  }
  if (!input.content.trim() || input.content.trim().length < 4) {
    return { valid: false, error: 'Please enter memory details to store.' };
  }
  const secretCheck = detectSensitiveSecret(`${input.title} ${input.content}`);
  if (secretCheck.hasSecret) {
    return { valid: false, error: secretCheck.reason };
  }
  return { valid: true };
}

export function retrieveRelevantMemories(memories: MemoryItem[], query: string, limit = 5): MemoryItem[] {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9\u0B80-\u0BFF]+/)
    .filter((tok) => tok.length >= 2);

  if (tokens.length === 0) {
    return memories.filter((m) => !m.sensitive).slice(0, limit);
  }

  const scored = memories.map((item) => {
    const haystack = `${item.title} ${item.content} ${item.tags.join(' ')} ${item.category}`.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) {
        score += item.title.toLowerCase().includes(token) ? 3 : 1;
      }
    }
    return { item, score };
  });

  const matches = scored.filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score);
  if (matches.length === 0) {
    return memories.filter((m) => !m.sensitive).slice(0, Math.min(3, limit));
  }
  return matches.slice(0, limit).map((entry) => entry.item);
}
