import type { DepartmentId, OperatingMode, AppView } from './types';

export interface RouteDecision {
  model: string;
  tier: 'cloud-fast' | 'cloud-complex' | 'cloud-vision' | 'local-offline';
  label: string;
  rationale: string;
  estimatedCostNote: string;
  available: boolean;
}

export function selectModelRoute(params: {
  prompt: string;
  mode: OperatingMode;
  hasImage?: boolean;
  privacySensitive?: boolean;
  preferComplex?: boolean;
}): RouteDecision {
  const { prompt, mode, hasImage, privacySensitive, preferComplex } = params;

  if (mode === 'offline') {
    return {
      model: 'local-thor-offline',
      tier: 'local-offline',
      label: 'Local Offline Mode',
      rationale: 'Internet or offline toggle is active. Using local memory search, intent routing, and rule-based command planning only.',
      estimatedCostNote: 'Free (local device)',
      available: true,
    };
  }

  if (privacySensitive) {
    return {
      model: 'local-thor-offline',
      tier: 'local-offline',
      label: 'Local Privacy Route',
      rationale: 'Task marked privacy-sensitive. Keeping data local instead of sending to cloud AI.',
      estimatedCostNote: 'Free (local device)',
      available: true,
    };
  }

  if (hasImage) {
    return {
      model: 'gemini-helium',
      tier: 'cloud-vision',
      label: 'Gemini Helium Vision',
      rationale: 'Selected multimodal cloud model for OCR, object detection, and structured scene observation.',
      estimatedCostNote: 'Standard cloud API call',
      available: true,
    };
  }

  const isComplex =
    preferComplex ||
    prompt.length > 260 ||
    /\b(architecture|database schema|debug|security audit|multi-step|business plan|screenplay|shader|three\.js|algorithm)\b/i.test(
      prompt
    );

  if (isComplex) {
    return {
      model: 'gemini-helium',
      tier: 'cloud-complex',
      label: 'Gemini Helium Reasoning',
      rationale:
        'Complex engineering/strategy task routed to Gemini Helium (high reasoning) inside this free-tier applet; production deployments can opt into gemini-4-neon or gemini-4-carbon with a paid billing key.',
      estimatedCostNote: 'Standard cloud API call (high-reasoning mode)',
      available: true,
    };
  }

  return {
    model: 'gemini-helium',
    tier: 'cloud-fast',
    label: 'Gemini Helium Fast',
    rationale: 'Everyday conversational, Tanglish, or drafting task routed to fast default Gemini model.',
    estimatedCostNote: 'Standard cloud API call',
    available: true,
  };
}

export interface VoiceCommandIntent {
  isCommand: boolean;
  action: 'navigate' | 'toggle_mode' | 'open_approvals' | 'prompt_thor' | 'open_camera';
  targetView?: AppView;
  targetDepartment?: DepartmentId;
  targetMode?: OperatingMode;
  confirmationText: string;
  normalizedQuery: string;
}

export function parseVoiceCommand(rawTranscript: string): VoiceCommandIntent {
  let cleaned = rawTranscript.trim();
  // Strip optional wake word prefix ("Hey THOR", "THOR", "தோர")
  cleaned = cleaned.replace(/^(hey\s+)?thor[,:\s-]*/i, '').trim();
  const lower = cleaned.toLowerCase();

  if (/\b(open camera|analyze my surroundings|start camera|vision open|camera open|thira camera)\b/.test(lower)) {
    return {
      isCommand: true,
      action: 'open_camera',
      targetView: 'vision',
      targetDepartment: 'VISION',
      confirmationText: 'Opening THOR Vision studio. Camera activation requires your explicit permission.',
      normalizedQuery: cleaned,
    };
  }

  if (/\b(open approvals|show approvals|approval queue|pending approvals)\b/.test(lower)) {
    return {
      isCommand: true,
      action: 'open_approvals',
      targetView: 'security',
      targetDepartment: 'SECURITY',
      confirmationText: 'Opening the Owner Approval Queue in THOR Security.',
      normalizedQuery: cleaned,
    };
  }

  if (/\b(open memory|show memory|memory vault|my profile)\b/.test(lower)) {
    return {
      isCommand: true,
      action: 'navigate',
      targetView: 'memory',
      targetDepartment: 'MEMORY',
      confirmationText: 'Opening THOR Memory Vault.',
      normalizedQuery: cleaned,
    };
  }

  if (/\b(open departments|show departments|open studio|open workbench)\b/.test(lower)) {
    return {
      isCommand: true,
      action: 'navigate',
      targetView: 'departments',
      targetDepartment: 'DEV',
      confirmationText: 'Opening the 15-Department Workbench and Architecture Blueprint.',
      normalizedQuery: cleaned,
    };
  }

  if (/\b(go offline|offline mode|switch to offline)\b/.test(lower)) {
    return {
      isCommand: true,
      action: 'toggle_mode',
      targetMode: 'offline',
      targetDepartment: 'CORE',
      confirmationText: 'Switching THOR to Offline mode. Cloud AI and online APIs are paused.',
      normalizedQuery: cleaned,
    };
  }

  if (/\b(go online|online mode|switch to online)\b/.test(lower)) {
    return {
      isCommand: true,
      action: 'toggle_mode',
      targetMode: 'online',
      targetDepartment: 'CORE',
      confirmationText: 'Switching THOR to Online mode. Cloud Gemini reasoning is ready.',
      normalizedQuery: cleaned,
    };
  }

  if (/\b(open security|audit log|permission)\b/.test(lower)) {
    return {
      isCommand: true,
      action: 'navigate',
      targetView: 'security',
      targetDepartment: 'SECURITY',
      confirmationText: 'Opening THOR Security and Audit Log.',
      normalizedQuery: cleaned,
    };
  }

  if (/\b(open home|command center|main screen|go home)\b/.test(lower)) {
    return {
      isCommand: true,
      action: 'navigate',
      targetView: 'command',
      targetDepartment: 'CORE',
      confirmationText: 'Returning to THOR Command Core.',
      normalizedQuery: cleaned,
    };
  }

  return {
    isCommand: false,
    action: 'prompt_thor',
    confirmationText: `Forwarding to THOR: "${cleaned || rawTranscript}"`,
    normalizedQuery: cleaned || rawTranscript,
  };
}
