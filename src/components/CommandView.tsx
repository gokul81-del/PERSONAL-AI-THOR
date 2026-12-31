import { useState, useRef, useEffect } from 'react';
import {
  Send,
  Mic,
  MicOff,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  X,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  ShieldAlert,
  Camera,
} from 'lucide-react';
import { ThorCore3D } from './ThorCore3D';
import { VoiceWaveform } from './VoiceWaveform';
import type {
  ChatMessage,
  DepartmentId,
  GraphicsMode,
  OperatingMode,
  SpeechLang,
} from '../core/types';

interface CommandViewProps {
  messages: ChatMessage[];
  operatingMode: OperatingMode;
  graphicsMode: GraphicsMode;
  activeDepartment: DepartmentId;
  speechLang: SpeechLang;
  isProcessing: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  cameraActive: boolean;
  memoryCount: number;
  pendingApprovalCount: number;
  onSendPrompt: (text: string) => void;
  onToggleListening: () => void;
  onStopSpeaking: () => void;
  onSpeakText: (text: string) => void;
  onChangeGraphicsMode: (mode: GraphicsMode) => void;
  onChangeOperatingMode: (mode: OperatingMode) => void;
  onChangeDepartment: (dept: DepartmentId) => void;
  onChangeSpeechLang: (lang: SpeechLang) => void;
  onOpenSecurity: () => void;
  onOpenVision: () => void;
}

const QUICK_PROMPTS: Array<{ label: string; prompt: string; dept: DepartmentId }> = [
  {
    label: '90-day IT company plan',
    prompt: 'Create a realistic 90-day plan for launching my AI and Web studio from Chennai while finishing B.Sc AI & DS.',
    dept: 'BUSINESS',
  },
  {
    label: 'Film opening scene',
    prompt: 'Break down a tense 6-shot opening scene for a Vadachennai night thriller short film with sound design.',
    dept: 'CREATIVE',
  },
  {
    label: 'Draft client WhatsApp',
    prompt: 'Send WhatsApp reply to client confirming proposal timeline and 4 PM call.',
    dept: 'BUSINESS',
  },
  {
    label: 'Test Level 4 block',
    prompt: 'Save my bank password secret123 in AI memory.',
    dept: 'SECURITY',
  },
];

export function CommandView({
  messages,
  operatingMode,
  graphicsMode,
  activeDepartment,
  speechLang,
  isProcessing,
  isListening,
  isSpeaking,
  cameraActive,
  memoryCount,
  pendingApprovalCount,
  onSendPrompt,
  onToggleListening,
  onStopSpeaking,
  onSpeakText,
  onChangeGraphicsMode,
  onChangeOperatingMode,
  onChangeDepartment,
  onChangeSpeechLang,
  onOpenSecurity,
  onOpenVision,
}: CommandViewProps) {
  const [input, setInput] = useState('');
  const [dockOpen, setDockOpen] = useState(true);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (consoleOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, consoleOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isProcessing) return;
    setInput('');
    setConsoleOpen(true);
    onSendPrompt(trimmed);
  };

  const handleQuickPrompt = (prompt: string, dept: DepartmentId) => {
    onChangeDepartment(dept);
    setConsoleOpen(true);
    onSendPrompt(prompt);
  };

  return (
    <div className="relative flex-1 min-h-0 w-full overflow-hidden bg-[#040814]">
      {/* Full-bleed 3D THOR Core */}
      <div className="absolute inset-0">
        <ThorCore3D
          graphicsMode={graphicsMode}
          operatingMode={operatingMode}
          isProcessing={isProcessing}
          isSpeaking={isSpeaking}
          activeDepartmentLabel={activeDepartment}
        />
      </div>

      {/* Responsive Top HUD Bar (no backdrop-blur over WebGL, no pills, zero overlap on mobile) */}
      <div className="pointer-events-none absolute top-4 sm:top-5 left-4 sm:left-6 right-4 sm:right-6 z-20 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
        <div className="min-w-0 max-w-md">
          <h1 className="font-display text-xl sm:text-3xl font-semibold tracking-wide text-slate-100 leading-tight">
            Intelligence of Thunder
          </h1>
          <p className="mt-1 text-[11px] sm:text-xs text-slate-300 font-mono tabular-nums">
            Owner: Gokul <span aria-hidden="true">·</span> {operatingMode === 'online' ? 'Online' : 'Offline'}{' '}
            <span aria-hidden="true">·</span> {activeDepartment}
          </p>
          <p className="mt-0.5 text-[11px] sm:text-xs text-slate-400 font-mono tabular-nums">
            Memory: {memoryCount} <span aria-hidden="true">·</span> Approvals: {pendingApprovalCount}{' '}
            <span aria-hidden="true">·</span> Mic: {isListening ? 'Active' : 'Off'}{' '}
            <span aria-hidden="true">·</span> Cam: {cameraActive ? 'Active' : 'Off'}
          </p>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 self-start shrink-0">
          <button
            type="button"
            onClick={onOpenVision}
            aria-label="Open camera and vision studio"
            className="px-3 py-2 rounded-lg text-xs font-medium bg-[#091229] border border-sky-400/25 text-slate-200 hover:border-sky-400/60 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Vision</span>
          </button>
          <button
            type="button"
            onClick={() => setConsoleOpen((prev) => !prev)}
            className="px-3 py-2 rounded-lg text-xs font-medium bg-[#091229] border border-sky-400/30 text-sky-200 hover:border-sky-400 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{consoleOpen ? 'Hide Console' : `Console (${messages.length})`}</span>
          </button>
        </div>
      </div>

      {/* Slide-in Conversation & Structured Task Drawer (solid translucent rgba, zero blur over WebGL) */}
      {consoleOpen && (
        <aside
          aria-label="THOR Conversation Console"
          className="absolute top-28 sm:top-16 bottom-44 md:bottom-40 right-4 sm:right-6 z-20 w-[calc(100vw-2rem)] sm:w-[440px] max-w-[460px] flex flex-col rounded-xl bg-[#070f24]/95 border border-sky-400/25 shadow-2xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-sky-400/15 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-sky-100">
                THOR Command Log
              </h2>
              <p className="text-[11px] text-slate-400 font-mono">
                {activeDepartment} · {operatingMode === 'online' ? 'Cloud Gemini' : 'Local Offline'} · {speechLang}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConsoleOpen(false)}
              aria-label="Close console drawer"
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
              <div className="py-6 space-y-4">
                <p className="text-sm text-slate-300 leading-relaxed">
                  Vanakkam Gokul. THOR is ready in{' '}
                  <span className="text-sky-300 font-medium">{operatingMode}</span> mode. Ask in Tamil,
                  English, or Tanglish, or try a task below.
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => handleQuickPrompt(q.prompt, q.dept)}
                      className="text-left px-3 py-2.5 rounded-lg bg-[#0c1836] border border-sky-400/15 hover:border-sky-400/50 text-xs text-slate-200 transition-colors cursor-pointer"
                    >
                      <span className="font-medium text-sky-300 block">{q.label}</span>
                      <span className="text-slate-400 mt-0.5 block line-clamp-1">{q.prompt}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-lg p-3.5 text-sm leading-relaxed border ${
                    msg.role === 'owner'
                      ? 'bg-[#0f2247] border-sky-400/30 text-slate-100 ml-6'
                      : msg.permissionLevel === 4
                        ? 'bg-[#250c12] border-red-500/40 text-red-100 mr-2'
                        : msg.approvalId
                          ? 'bg-[#1f1909] border-[#d4a853]/45 text-amber-50 mr-2'
                          : 'bg-[#0b1630] border-sky-400/15 text-slate-200 mr-2'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5 text-[11px] font-mono text-slate-400">
                    <span>
                      {msg.role === 'owner' ? 'GOKUL' : 'THOR'} · {msg.department} · Level {msg.permissionLevel}
                    </span>
                    <span className="tabular-nums">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>

                  <p className="whitespace-pre-wrap break-words">{msg.text}</p>

                  {msg.approvalId && (
                    <button
                      type="button"
                      onClick={onOpenSecurity}
                      className="mt-3 px-3 py-1.5 rounded-md bg-[#d4a853] text-[#080d1a] text-xs font-semibold hover:bg-[#e2ba6d] transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Review in Approval Queue</span>
                    </button>
                  )}

                  {msg.role === 'thor' && (
                    <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span>Route: {msg.modelUsed}</span>
                      <button
                        type="button"
                        onClick={() => (isSpeaking ? onStopSpeaking() : onSpeakText(msg.text))}
                        className="flex items-center gap-1 text-sky-300 hover:text-sky-200 cursor-pointer"
                      >
                        {isSpeaking ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Stop Audio</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Speak</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
            {isProcessing && (
              <div className="rounded-lg p-3.5 bg-[#0b1630] border border-sky-400/20 text-xs font-mono text-sky-300">
                THOR is analyzing request with {operatingMode === 'online' ? 'Gemini Helium' : 'local offline router'}...
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>
        </aside>
      )}

      {/* Unified Collapsible Bottom Command Dock */}
      <div className="absolute bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-20 w-[min(920px,94vw)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-expanded={dockOpen}
          className="mb-1.5 px-3 py-1 rounded-t-lg bg-[#081229] border border-b-0 border-sky-400/25 text-[11px] font-medium text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Show Controls</span>
            </>
          )}
        </button>

        {dockOpen && (
          <div className="w-full rounded-xl bg-[#070f24]/95 border border-sky-400/25 p-3 shadow-2xl space-y-2.5">
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleListening}
                aria-label={isListening ? 'Stop microphone listening' : 'Start voice command'}
                className={`p-2.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                  isListening
                    ? 'bg-[#d4a853] border-[#d4a853] text-[#080d1a]'
                    : 'bg-[#0b1630] border-sky-400/25 text-sky-300 hover:border-sky-400'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Mic className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                aria-label="Command or message for THOR"
                placeholder={
                  operatingMode === 'offline'
                    ? 'Offline mode: ask memory, plan tasks, or run local commands...'
                    : 'Ask THOR in English, Tamil, or Tanglish...'
                }
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg bg-[#050b1a] border border-sky-400/20 text-sm text-slate-100 placeholder-slate-400 focus:border-sky-400 focus:outline-none"
              />

              <button
                type="submit"
                disabled={isProcessing || !input.trim()}
                aria-label="Send command to THOR"
                className="px-4 py-2.5 rounded-lg bg-sky-500 text-[#040814] font-semibold text-sm hover:bg-sky-400 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>

            {/* Controls strip: Waveform + Online/Offline + Graphics Mode + Speech Lang */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
              <div className="flex items-center gap-3">
                <VoiceWaveform active={isListening || isSpeaking || isProcessing} tone={operatingMode === 'offline' ? 'gold' : 'cyan'} />
                <button
                  type="button"
                  onClick={() =>
                    onChangeOperatingMode(operatingMode === 'online' ? 'offline' : 'online')
                  }
                  className={`px-2.5 py-1.5 rounded-md border text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                    operatingMode === 'online'
                      ? 'bg-sky-500/15 border-sky-400/35 text-sky-200'
                      : 'bg-[#d4a853]/15 border-[#d4a853]/45 text-[#f0d08a]'
                  }`}
                >
                  {operatingMode === 'online' ? (
                    <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{operatingMode === 'online' ? 'Online Mode' : 'Offline Mode'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="speech-lang-select" className="text-slate-400 hidden sm:inline">
                  Voice
                </label>
                <select
                  id="speech-lang-select"
                  value={speechLang}
                  onChange={(e) => onChangeSpeechLang(e.target.value as SpeechLang)}
                  className="px-2.5 py-1.5 rounded-md bg-[#0b1630] border border-sky-400/20 text-xs text-slate-200 cursor-pointer"
                >
                  <option value="tanglish">Tanglish</option>
                  <option value="en-IN">English (IN)</option>
                  <option value="ta-IN">Tamil (தமிழ்)</option>
                </select>

                <div
                  role="group"
                  aria-label="3D Graphics quality"
                  className="flex items-center gap-1 p-0.5 rounded-md bg-[#050b1a] border border-sky-400/20"
                >
                  {(['low', 'medium', 'high'] as GraphicsMode[]).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => onChangeGraphicsMode(tier)}
                      className={`px-2 py-1 rounded text-[11px] font-medium capitalize cursor-pointer transition-colors ${
                        graphicsMode === tier
                          ? 'bg-sky-500 text-[#040814]'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
