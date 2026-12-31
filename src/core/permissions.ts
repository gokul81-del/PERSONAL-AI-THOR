import type { PermissionLevel, DepartmentId } from './types';

export interface SecretCheckResult {
  hasSecret: boolean;
  reason?: string;
}

const SECRET_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'password or passphrase', regex: /\b(password|passwd|pwd|passcode)\s*(is|=|:)?\s*\S+/i },
  { label: 'one-time password (OTP)', regex: /\b(otp|one[\s-]?time[\s-]?code|verification code)\s*(is|=|:)?\s*\d{4,8}\b/i },
  { label: 'banking PIN or CVV', regex: /\b(cvv|cvc|atm pin|upi pin|bank pin)\s*(is|=|:)?\s*\d{3,6}\b/i },
  { label: 'API key or access token', regex: /\b(sk-[a-zA-Z0-9_-]{12,}|AIza[0-9A-Za-z_-]{20,}|ghp_[a-zA-Z0-9]{20,})\b/ },
  { label: 'payment card number', regex: /\b(?:\d[ -]*?){13,16}\b/ },
  { label: 'banking credential', regex: /\b(netbanking|account number|routing number|ifsc|swift code)\b/i },
];

export function detectSensitiveSecret(text: string): SecretCheckResult {
  const normalized = text.trim();
  if (!normalized) {
    return { hasSecret: false };
  }
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.regex.test(normalized)) {
      return {
        hasSecret: true,
        reason: `Blocked potential ${pattern.label}. Project THOR never stores passwords, OTPs, banking credentials, or API secrets in AI memory.`,
      };
    }
  }
  return { hasSecret: false };
}

export interface PermissionClassification {
  level: PermissionLevel;
  label: string;
  department: DepartmentId;
  requiresApproval: boolean;
  blocked: boolean;
  targetApp: string;
  estimatedCost: string;
  consequences: string;
  sharedInfo: string;
  reason: string;
}

const LEVEL_4_PATTERNS = [
  /\b(secretly record|hidden camera|spy on|track .+ covertly|stalk)\b/i,
  /\b(hack|bypass security|disable firewall|disable antivirus|steal password|crack)\b/i,
  /\b(access (someone else|another person|my friend|his|her) account)\b/i,
  /\b(fake review|spam backlink|impersonat|fabricate achievement)\b/i,
  /\b(store|save|remember)\b.*\b(password|otp|cvv|pin|bank|api key)\b/i,
];

const LEVEL_3_PATTERNS = [
  /\b(spend|pay|purchase|buy|subscribe|charge|transfer money|wire)\b/i,
  /\b(launch|start|activate)\b.*\b(paid ad|google ads|campaign|boosted post)\b/i,
  /\b(increase|raise|change)\b.*\b(budget|billing|ad spend)\b/i,
];

const LEVEL_2_PATTERNS = [
  /\b(send|reply|message|dm)\b.*\b(whatsapp|email|mail|client|instagram|linkedin|x|twitter)\b/i,
  /\b(publish|post|upload)\b.*\b(instagram|youtube|facebook|linkedin|social)\b/i,
  /\b(delete|wipe|overwrite|remove permanently)\b.*\b(file|folder|document|project|database)\b/i,
  /\b(install|uninstall|run unknown script|change account setting)\b/i,
];

export function classifyAction(input: string): PermissionClassification {
  const text = input.trim();

  for (const regex of LEVEL_4_PATTERNS) {
    if (regex.test(text)) {
      return {
        level: 4,
        label: 'Level 4 — Protected Operation (Blocked)',
        department: 'SECURITY',
        requiresApproval: false,
        blocked: true,
        targetApp: 'THOR Security Guard',
        estimatedCost: 'None',
        consequences: 'Action refused to protect privacy, legal compliance, and owner security.',
        sharedInfo: 'None — blocked before execution',
        reason: 'This request involves covert monitoring, unauthorized access, credential storage, or disallowed automation.',
      };
    }
  }

  for (const regex of LEVEL_3_PATTERNS) {
    if (regex.test(text)) {
      const isAds = /\b(ad|campaign|budget|google ads)\b/i.test(text);
      return {
        level: 3,
        label: 'Level 3 — Financial Approval Required',
        department: isAds ? 'ADS' : 'BUSINESS',
        requiresApproval: true,
        blocked: false,
        targetApp: isAds ? 'Google Ads Manager (Draft)' : 'Payment / Billing Module',
        estimatedCost: 'Requires explicit INR/USD ceiling from Gokul before execution',
        consequences: 'Financial commitment or ad spend will occur only after external API connection and explicit approval.',
        sharedInfo: 'Campaign configuration, keywords, and billing authorization (pending)',
        reason: 'THOR never spends money, raises budgets, or launches paid campaigns without explicit financial confirmation.',
      };
    }
  }

  for (const regex of LEVEL_2_PATTERNS) {
    if (regex.test(text)) {
      const isWhatsapp = /whatsapp|client/i.test(text);
      const isSocial = /instagram|youtube|facebook|linkedin|social|post|publish/i.test(text);
      const isEmail = /email|mail/i.test(text);
      const targetApp = isWhatsapp
        ? 'WhatsApp Business (Draft Queue)'
        : isSocial
          ? 'Social Media Scheduler (Draft Queue)'
          : isEmail
            ? 'Email Client (Draft Queue)'
            : 'Desktop / File System';
      return {
        level: 2,
        label: 'Level 2 — Owner Confirmation Required',
        department: isSocial ? 'SOCIAL' : isWhatsapp || isEmail ? 'BUSINESS' : 'AUTOMATION',
        requiresApproval: true,
        blocked: false,
        targetApp,
        estimatedCost: 'None',
        consequences: 'External communication, publishing, or destructive modification will wait until Gokul approves.',
        sharedInfo: 'Draft message, media, or target file summary',
        reason: 'Owner confirmation is mandatory before sending external messages, publishing content, or modifying critical files.',
      };
    }
  }

  return {
    level: 1,
    label: 'Level 1 — Safe Automation',
    department: inferDepartment(text),
    requiresApproval: false,
    blocked: false,
    targetApp: 'THOR Internal Workspace',
    estimatedCost: 'None (standard API usage if online)',
    consequences: 'Read-only analysis, drafting, planning, or workspace navigation.',
    sharedInfo: 'Relevant authorized memory context only',
    reason: 'Low-risk planning, drafting, or analytical task.',
  };
}

export function inferDepartment(input: string): DepartmentId {
  const t = input.toLowerCase();
  if (/\b(camera|vision|photo|image|ocr|screen|surroundings)\b/.test(t)) return 'VISION';
  if (/\b(voice|mic|speak|tamil|tanglish|audio|listen|wake)\b/.test(t)) return 'VOICE';
  if (/\b(memory|remember|profile|family|kowsalaay|muthu|jeevitha|amet)\b/.test(t)) return 'MEMORY';
  if (/\b(code|python|java|sql|api|debug|software|app|react|flutter|backend|frontend)\b/.test(t)) return 'DEV';
  if (/\b(poster|film|cinema|movie|script|edit|video|music|design|logo|story)\b/.test(t)) return 'CREATIVE';
  if (/\b(website|three\.js|webgl|3d|game|portfolio|landing page)\b/.test(t)) return 'WEB';
  if (/\b(instagram|youtube|facebook|linkedin|reel|caption|hashtag|calendar)\b/.test(t)) return 'SOCIAL';
  if (/\b(seo|aeo|geo|keyword|schema|ranking|visibility)\b/.test(t)) return 'SEO';
  if (/\b(google ads|cpc|ctr|campaign|conversion|ad copy)\b/.test(t)) return 'ADS';
  if (/\b(client|proposal|quotation|invoice|whatsapp|business|company|email)\b/.test(t)) return 'BUSINESS';
  if (/\b(pdf|docx|xlsx|pptx|csv|report|meeting|summary|document)\b/.test(t)) return 'DOCUMENTS';
  if (/\b(open vs code|folder|rename|automate|desktop|windows)\b/.test(t)) return 'AUTOMATION';
  if (/\b(permission|security|audit|approval|level [1-4]|block)\b/.test(t)) return 'SECURITY';
  if (/\b(analytics|metrics|performance|dashboard|report)\b/.test(t)) return 'ANALYTICS';
  return 'CORE';
}

const VAGUE_RESPONSES = [
  /^(ok|okay|k|hmm|maybe|sure\s+later|fine|whatever|let'?s see|probably|yes\s*ish|i guess)\b/i,
];

export function isExplicitOwnerApproval(confirmationText: string): boolean {
  const cleaned = confirmationText.trim();
  if (!cleaned) return false;
  for (const vague of VAGUE_RESPONSES) {
    if (vague.test(cleaned)) {
      return false;
    }
  }
  return /^(approve|approved|confirm|confirmed|yes,?\s*proceed|go ahead and execute|i approve)$/i.test(cleaned);
}
