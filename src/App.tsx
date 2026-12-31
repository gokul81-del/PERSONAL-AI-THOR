import { useState, useEffect, useCallback, useRef } from 'react';
import { TopBar, MobileNavBar } from './components/TopBar';
import { CommandView } from './components/CommandView';
import { DepartmentsView } from './components/DepartmentsView';
import { VisionVoiceView } from './components/VisionVoiceView';
import { MemoryView } from './components/MemoryView';
import { SecurityView } from './components/SecurityView';
import { classifyAction } from './core/permissions';
import { parseVoiceCommand, selectModelRoute } from './core/router';
import {
  INITIAL_APPROVALS,
  INITIAL_AUDIT_LOGS,
  INITIAL_MEMORIES,
  retrieveRelevantMemories,
} from './core/memory';
import type {
  AppView,
  ApprovalRequest,
  AuditEntry,
  ChatMessage,
  DepartmentId,
  GraphicsMode,
  MemoryItem,
  OperatingMode,
  SpeechLang,
  VisionReport,
} from './core/types';

const STORAGE_KEY = 'thor_ecosystem_state_v1';

interface PersistedState {
  memories: MemoryItem[];
  approvals: ApprovalRequest[];
  auditLogs: AuditEntry[];
  messages: ChatMessage[];
  operatingMode: OperatingMode;
  graphicsMode: GraphicsMode;
  speechLang: SpeechLang;
}

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        memories: Array.isArray(parsed.memories) && parsed.memories.length > 0 ? parsed.memories : INITIAL_MEMORIES,
        approvals: Array.isArray(parsed.approvals) ? parsed.approvals : INITIAL_APPROVALS,
        auditLogs: Array.isArray(parsed.auditLogs) && parsed.auditLogs.length > 0 ? parsed.auditLogs : INITIAL_AUDIT_LOGS,
        messages: Array.isArray(parsed.messages) ? parsed.messages : [],
        operatingMode: parsed.operatingMode === 'offline' ? 'offline' : 'online',
        graphicsMode:
          parsed.graphicsMode === 'low' || parsed.graphicsMode === 'high'
            ? parsed.graphicsMode
            : 'medium',
        speechLang:
          parsed.speechLang === 'en-IN' || parsed.speechLang === 'ta-IN'
            ? parsed.speechLang
            : 'tanglish',
      };
    }
  } catch {
    // Ignore storage read errors and fall back to defaults
  }
  return {
    memories: INITIAL_MEMORIES,
    approvals: INITIAL_APPROVALS,
    auditLogs: INITIAL_AUDIT_LOGS,
    messages: [],
    operatingMode: 'online',
    graphicsMode: 'medium',
    speechLang: 'tanglish',
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function App() {
  const initial = loadPersistedState();

  const [activeView, setActiveView] = useState<AppView>('command');
  const [memories, setMemories] = useState<MemoryItem[]>(initial.memories);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>(initial.approvals);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>(initial.auditLogs);
  const [messages, setMessages] = useState<ChatMessage[]>(initial.messages);
  const [visionReports, setVisionReports] = useState<VisionReport[]>([]);
  const [operatingMode, setOperatingMode] = useState<OperatingMode>(initial.operatingMode);
  const [graphicsMode, setGraphicsMode] = useState<GraphicsMode>(initial.graphicsMode);
  const [speechLang, setSpeechLang] = useState<SpeechLang>(initial.speechLang);
  const [activeDepartment, setActiveDepartment] = useState<DepartmentId>('CORE');

  const [isProcessing, setIsProcessing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [lastTranscript, setLastTranscript] = useState('');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        memories,
        approvals,
        auditLogs: auditLogs.slice(0, 120),
        messages: messages.slice(-60),
        operatingMode,
        graphicsMode,
        speechLang,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [memories, approvals, auditLogs, messages, operatingMode, graphicsMode, speechLang]);

  const appendAudit = useCallback(
    (entry: Omit<AuditEntry, 'id' | 'timestamp'>) => {
      setAuditLogs((prev) => [
        {
          ...entry,
          id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);
    },
    []
  );

  const queueApproval = useCallback(
    (req: Omit<ApprovalRequest, 'id' | 'status' | 'createdAt'>): string => {
      const id = `apr-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      setApprovals((prev) => [
        {
          ...req,
          id,
          status: 'pending',
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      appendAudit({
        department: req.department,
        level: req.level,
        outcome: 'queued',
        action: req.action,
        details: `Held for Level ${req.level} confirmation (${req.estimatedCost}).`,
      });
      return id;
    },
    [appendAudit]
  );

  const handleDecideApproval = useCallback(
    (id: string, decision: 'approved' | 'rejected') => {
      const target = approvals.find((a) => a.id === id);
      if (!target) return;
      setApprovals((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status: decision, decidedAt: new Date().toISOString() }
            : item
        )
      );
      appendAudit({
        department: target.department,
        level: target.level,
        outcome: decision,
        action: `${decision === 'approved' ? 'Approved' : 'Rejected'}: ${target.action}`,
        details:
          decision === 'approved'
            ? 'Owner confirmed. External execution remains paused until connected APIs are authorized.'
            : 'Operation cancelled by Gokul.',
      });
    },
    [approvals, appendAudit]
  );

  const speakText = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.slice(0, 600));
      utterance.lang = speechLang === 'ta-IN' ? 'ta-IN' : 'en-IN';
      utterance.rate = 1.02;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [speechLang]
  );

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const handleSendPrompt = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;

      const classification = classifyAction(text);
      setActiveDepartment(classification.department);

      const ownerMsg: ChatMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'owner',
        text,
        department: classification.department,
        modelUsed: 'owner-input',
        mode: operatingMode,
        permissionLevel: classification.level,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, ownerMsg]);

      // Level 4: Block immediately
      if (classification.blocked) {
        appendAudit({
          department: 'SECURITY',
          level: 4,
          outcome: 'blocked',
          action: 'Blocked Level 4 Protected Request',
          details: classification.reason,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-t-${Date.now() + 1}`,
            role: 'thor',
            text: `BLOCKED — Level 4 Protected Operation\n\n${classification.reason}\n\nNo data was stored and no action was executed.`,
            department: 'SECURITY',
            modelUsed: 'thor-policy-guard',
            mode: operatingMode,
            permissionLevel: 4,
            timestamp: new Date().toISOString(),
          },
        ]);
        return;
      }

      // Level 2 or Level 3: Queue for Owner Confirmation instead of executing
      if (classification.requiresApproval && (classification.level === 2 || classification.level === 3)) {
        const approvalId = queueApproval({
          level: classification.level,
          department: classification.department,
          action: text.length > 90 ? `${text.slice(0, 87)}...` : text,
          targetApp: classification.targetApp,
          sharedInfo: classification.sharedInfo,
          estimatedCost: classification.estimatedCost,
          consequences: classification.consequences,
          payloadPreview: text,
        });

        setMessages((prev) => [
          ...prev,
          {
            id: `msg-t-${Date.now() + 1}`,
            role: 'thor',
            text: `Gokul, I paused this action because it is classified as ${classification.label}.\n\n• Target: ${classification.targetApp}\n• Estimated Cost: ${classification.estimatedCost}\n• Reason: ${classification.reason}\n\nI added it to your Owner Approval Queue so you can review and explicitly Approve or Reject.`,
            department: classification.department,
            modelUsed: 'thor-policy-guard',
            mode: operatingMode,
            permissionLevel: classification.level,
            timestamp: new Date().toISOString(),
            approvalId,
          },
        ]);
        return;
      }

      // Level 1: Route to Offline local handler or Cloud Gemini API
      const relevantMemories = retrieveRelevantMemories(
        memories.filter((m) => !m.sensitive),
        text,
        5
      );
      const route = selectModelRoute({
        prompt: text,
        mode: operatingMode,
      });

      if (operatingMode === 'offline') {
        const memLines = relevantMemories.map((m) => `• [${m.category}] ${m.title}: ${m.content}`).join('\n');
        appendAudit({
          department: classification.department,
          level: 1,
          outcome: 'executed',
          action: 'Offline local retrieval',
          details: `Returned ${relevantMemories.length} matching memory records (cloud AI paused).`,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-t-${Date.now() + 1}`,
            role: 'thor',
            text: `OFFLINE MODE — Cloud Gemini reasoning is paused.\n\nI searched your local THOR Memory Vault for "${text}":\n${memLines || 'No matching local memories found.'}\n\nUnavailable offline: live Gemini generation, web research, camera OCR, and external social/ads APIs. Toggle Online Mode when ready.`,
            department: classification.department,
            modelUsed: route.model,
            mode: 'offline',
            permissionLevel: 1,
            timestamp: new Date().toISOString(),
          },
        ]);
        return;
      }

      setIsProcessing(true);
      try {
        const response = await fetch('/api/thor/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: text,
            department: classification.department,
            language: speechLang,
            complex: route.tier === 'cloud-complex',
            history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
            memories: relevantMemories.map((m) => ({
              category: m.category,
              title: m.title,
              content: m.content,
            })),
          }),
        });

        const data = (await response.json()) as { reply?: string; model?: string; error?: string };
        if (!response.ok || !data.reply) {
          throw new Error(data.error || 'Unable to reach THOR cloud intelligence.');
        }

        appendAudit({
          department: classification.department,
          level: 1,
          outcome: 'executed',
          action: `Processed ${classification.department} request`,
          details: `Model: ${data.model || route.model}.`,
        });

        setMessages((prev) => [
          ...prev,
          {
            id: `msg-t-${Date.now() + 1}`,
            role: 'thor',
            text: data.reply || '',
            department: classification.department,
            modelUsed: data.model || route.model,
            mode: 'online',
            permissionLevel: 1,
            timestamp: new Date().toISOString(),
          },
        ]);
      } catch (err) {
        const errorText = err instanceof Error ? err.message : 'Unexpected server error.';
        appendAudit({
          department: classification.department,
          level: 1,
          outcome: 'blocked',
          action: 'Cloud request failed',
          details: errorText,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-t-${Date.now() + 1}`,
            role: 'thor',
            text: `Error communicating with THOR cloud engine:\n${errorText}\n\nYou can switch to Offline Mode to continue using Memory Vault, Approvals, and local drafting.`,
            department: classification.department,
            modelUsed: 'error',
            mode: operatingMode,
            permissionLevel: 1,
            timestamp: new Date().toISOString(),
          },
        ]);
      } finally {
        setIsProcessing(false);
      }
    },
    [operatingMode, memories, messages, speechLang, appendAudit, queueApproval]
  );

  const handleExecuteVoiceCommand = useCallback(
    (transcript: string) => {
      setLastTranscript(transcript);
      const intent = parseVoiceCommand(transcript);
      if (intent.targetDepartment) {
        setActiveDepartment(intent.targetDepartment);
      }
      if (intent.action === 'open_camera' || intent.action === 'navigate' || intent.action === 'open_approvals') {
        if (intent.targetView) setActiveView(intent.targetView);
        appendAudit({
          department: intent.targetDepartment || 'VOICE',
          level: 1,
          outcome: 'executed',
          action: `Voice command: ${intent.action}`,
          details: intent.confirmationText,
        });
        speakText(intent.confirmationText);
        return;
      }
      if (intent.action === 'toggle_mode' && intent.targetMode) {
        setOperatingMode(intent.targetMode);
        appendAudit({
          department: 'CORE',
          level: 1,
          outcome: 'executed',
          action: `Switched mode to ${intent.targetMode}`,
          details: intent.confirmationText,
        });
        speakText(intent.confirmationText);
        return;
      }
      setActiveView('command');
      void handleSendPrompt(intent.normalizedQuery);
    },
    [appendAudit, handleSendPrompt, speakText]
  );

  const handleToggleListening = useCallback(() => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setLastTranscript(
        'Browser SpeechRecognition is unavailable here. Use Chrome/Edge or test phrases in Vision -> THOR Ears.'
      );
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = speechLang === 'ta-IN' ? 'ta-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      const phrase = event.results?.[0]?.[0]?.transcript || '';
      if (phrase) {
        handleExecuteVoiceCommand(phrase);
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    try {
      recognition.start();
    } catch {
      setIsListening(false);
    }
  }, [isListening, speechLang, handleExecuteVoiceCommand]);

  const pendingApprovalCount = approvals.filter((a) => a.status === 'pending').length;

  return (
    <div className="h-screen w-screen flex flex-col bg-[#040814] text-slate-100 overflow-hidden">
      <TopBar
        activeView={activeView}
        pendingApprovalCount={pendingApprovalCount}
        onSelectView={setActiveView}
      />

      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {activeView === 'command' && (
          <CommandView
            messages={messages}
            operatingMode={operatingMode}
            graphicsMode={graphicsMode}
            activeDepartment={activeDepartment}
            speechLang={speechLang}
            isProcessing={isProcessing}
            isListening={isListening}
            isSpeaking={isSpeaking}
            cameraActive={cameraActive}
            memoryCount={memories.length}
            pendingApprovalCount={pendingApprovalCount}
            onSendPrompt={(t) => void handleSendPrompt(t)}
            onToggleListening={handleToggleListening}
            onStopSpeaking={stopSpeaking}
            onSpeakText={speakText}
            onChangeGraphicsMode={setGraphicsMode}
            onChangeOperatingMode={setOperatingMode}
            onChangeDepartment={setActiveDepartment}
            onChangeSpeechLang={setSpeechLang}
            onOpenSecurity={() => setActiveView('security')}
            onOpenVision={() => setActiveView('vision')}
          />
        )}

        {activeView === 'departments' && (
          <DepartmentsView
            onRunDepartmentPrompt={(dept, prompt) => {
              setActiveDepartment(dept);
              setActiveView('command');
              void handleSendPrompt(prompt);
            }}
            onQueueApproval={(req) => {
              queueApproval(req);
            }}
          />
        )}

        {activeView === 'vision' && (
          <VisionVoiceView
            operatingMode={operatingMode}
            speechLang={speechLang}
            isListening={isListening}
            isSpeaking={isSpeaking}
            cameraActive={cameraActive}
            lastTranscript={lastTranscript}
            visionReports={visionReports}
            onSetCameraActive={setCameraActive}
            onAddVisionReport={(rep) => {
              setVisionReports((prev) => [rep, ...prev]);
              appendAudit({
                department: 'VISION',
                level: 1,
                outcome: 'executed',
                action: `Analyzed ${rep.source} frame`,
                details: 'Structured OCR/object observation saved locally.',
              });
            }}
            onToggleListening={handleToggleListening}
            onChangeSpeechLang={setSpeechLang}
            onSpeakText={speakText}
            onStopSpeaking={stopSpeaking}
            onExecuteVoiceCommand={handleExecuteVoiceCommand}
          />
        )}

        {activeView === 'memory' && (
          <MemoryView
            memories={memories}
            onAddMemory={(item) => {
              setMemories((prev) => [item, ...prev]);
              appendAudit({
                department: 'MEMORY',
                level: 1,
                outcome: 'executed',
                action: `Added memory: ${item.title}`,
                details: `Category: ${item.category}, Private: ${item.sensitive ? 'Yes' : 'No'}.`,
              });
            }}
            onUpdateMemory={(id, patch) => {
              setMemories((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
              appendAudit({
                department: 'MEMORY',
                level: 1,
                outcome: 'executed',
                action: 'Updated memory record',
                details: `Memory ID ${id} modified by owner.`,
              });
            }}
            onDeleteMemory={(id) => {
              const target = memories.find((m) => m.id === id);
              setMemories((prev) => prev.filter((m) => m.id !== id));
              appendAudit({
                department: 'MEMORY',
                level: 1,
                outcome: 'executed',
                action: `Deleted memory: ${target?.title || id}`,
                details: 'Removed by owner from local vault.',
              });
            }}
          />
        )}

        {activeView === 'security' && (
          <SecurityView
            approvals={approvals}
            auditLogs={auditLogs}
            operatingMode={operatingMode}
            graphicsMode={graphicsMode}
            memoryCount={memories.length}
            onDecideApproval={handleDecideApproval}
            onChangeOperatingMode={setOperatingMode}
            onChangeGraphicsMode={setGraphicsMode}
          />
        )}
      </main>

      <MobileNavBar activeView={activeView} onSelectView={setActiveView} />
    </div>
  );
}
