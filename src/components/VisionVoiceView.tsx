import { useState, useRef, useEffect } from 'react';
import { Camera, CameraOff, Upload, Mic, MicOff, Volume2, VolumeX, Eye } from 'lucide-react';
import { VoiceWaveform } from './VoiceWaveform';
import { parseVoiceCommand } from '../core/router';
import type { OperatingMode, SpeechLang, VisionReport } from '../core/types';

interface VisionVoiceViewProps {
  operatingMode: OperatingMode;
  speechLang: SpeechLang;
  isListening: boolean;
  isSpeaking: boolean;
  cameraActive: boolean;
  lastTranscript: string;
  visionReports: VisionReport[];
  onSetCameraActive: (active: boolean) => void;
  onAddVisionReport: (report: VisionReport) => void;
  onToggleListening: () => void;
  onChangeSpeechLang: (lang: SpeechLang) => void;
  onSpeakText: (text: string) => void;
  onStopSpeaking: () => void;
  onExecuteVoiceCommand: (transcript: string) => void;
}

export function VisionVoiceView({
  operatingMode,
  speechLang,
  isListening,
  isSpeaking,
  cameraActive,
  lastTranscript,
  visionReports,
  onSetCameraActive,
  onAddVisionReport,
  onToggleListening,
  onChangeSpeechLang,
  onSpeakText,
  onStopSpeaking,
  onExecuteVoiceCommand,
}: VisionVoiceViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [visionPrompt, setVisionPrompt] = useState(
    'Describe visible objects, general room layout, readable text (OCR), and state any uncertainties honestly.'
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [visionError, setVisionError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState('image/jpeg');
  const [testPhrase, setTestPhrase] = useState('THOR, open camera and analyze my surroundings');

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      onSetCameraActive(false);
    };
  }, [onSetCameraActive]);

  const startCamera = async () => {
    setVisionError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setVisionError('Camera API is unavailable in this browser. Upload an image instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      onSetCameraActive(true);
    } catch {
      setVisionError(
        'Camera permission was denied or no camera device was found. You can still upload any image for THOR Vision OCR analysis.'
      );
      onSetCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    onSetCameraActive(false);
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || !cameraActive) return;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(video.videoWidth, 320);
    canvas.height = Math.max(video.videoHeight, 240);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setPreviewUrl(dataUrl);
    setPreviewMime('image/jpeg');
    setVisionError(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setVisionError('Please select a valid image file (JPEG, PNG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
        setPreviewMime(file.type || 'image/jpeg');
        setVisionError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const analyzeImage = async () => {
    if (!previewUrl) {
      setVisionError('Capture a camera frame or upload an image first.');
      return;
    }
    if (operatingMode === 'offline') {
      setVisionError(
        'THOR is currently in Offline mode. Cloud Gemini Vision analysis is unavailable offline. Switch to Online mode to run OCR and scene observation.'
      );
      return;
    }
    setAnalyzing(true);
    setVisionError(null);
    try {
      const response = await fetch('/api/thor/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: previewUrl,
          mimeType: previewMime,
          prompt: visionPrompt,
        }),
      });
      const data = (await response.json()) as { analysis?: string; error?: string };
      if (!response.ok || !data.analysis) {
        setVisionError(data.error || 'Vision analysis failed. Please try again.');
        return;
      }
      onAddVisionReport({
        id: `vis-${Date.now()}`,
        timestamp: new Date().toISOString(),
        source: cameraActive ? 'camera' : 'upload',
        prompt: visionPrompt,
        analysis: data.analysis,
        imagePreview: previewUrl,
        mode: operatingMode,
      });
    } catch {
      setVisionError('Network error reaching /api/thor/vision. Check your connection.');
    } finally {
      setAnalyzing(false);
    }
  };

  const previewIntent = parseVoiceCommand(testPhrase);

  return (
    <div className="flex-1 overflow-y-auto bg-[#040814] px-4 sm:px-8 py-6 pb-24 md:pb-12">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="border-b border-sky-400/15 pb-5">
          <h1 className="font-display text-3xl font-semibold text-slate-100">
            THOR Eyes & Ears Studio
          </h1>
          <p className="mt-2 text-sm text-slate-300 max-w-2xl leading-relaxed">
            Permission-based camera vision with structured OCR reports, plus Tamil, English, and Tanglish voice command intelligence. Camera and microphone never record covertly.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* THOR EYES — Computer Vision */}
          <section className="rounded-xl bg-[#081126] border border-sky-400/20 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  THOR Eyes — Camera & OCR
                </h2>
                <p className="text-xs font-mono text-slate-400 mt-0.5">
                  Camera: {cameraActive ? 'ACTIVE (Owner Permitted)' : 'Inactive'} · Mode: {operatingMode}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {cameraActive ? (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-3 py-2 rounded-lg bg-red-500/20 border border-red-400/40 text-red-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <CameraOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Stop Camera</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="px-3 py-2 rounded-lg bg-sky-500 text-[#040814] text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-sky-400"
                  >
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open Camera</span>
                  </button>
                )}
              </div>
            </div>

            <div className="relative aspect-video w-full rounded-lg bg-[#040918] border border-sky-400/15 overflow-hidden flex items-center justify-center">
              <video
                ref={videoRef}
                muted
                playsInline
                className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              />
              {!cameraActive && previewUrl && (
                <img
                  src={previewUrl}
                  alt="Selected frame for THOR Vision analysis"
                  className="w-full h-full object-contain"
                />
              )}
              {!cameraActive && !previewUrl && (
                <div className="text-center px-6 space-y-2">
                  <Eye className="w-8 h-8 text-sky-400/50 mx-auto" aria-hidden="true" />
                  <p className="text-xs text-slate-400">
                    Click <strong className="text-slate-200">Open Camera</strong> for a permitted live capture, or upload an image below.
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {cameraActive && (
                <button
                  type="button"
                  onClick={captureFrame}
                  className="px-3.5 py-2 rounded-lg bg-[#d4a853] text-[#080d1a] text-xs font-semibold cursor-pointer hover:bg-[#e2ba6d]"
                >
                  Capture Frame
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
                aria-label="Upload image for THOR Vision"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-lg bg-[#0b1630] border border-sky-400/25 text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:border-sky-400/60"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Upload Image</span>
              </button>
            </div>

            <div>
              <label htmlFor="vision-prompt" className="block text-xs font-medium text-slate-300 mb-1.5">
                Observation Prompt
              </label>
              <textarea
                id="vision-prompt"
                rows={2}
                value={visionPrompt}
                onChange={(e) => setVisionPrompt(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100"
              />
            </div>

            <button
              type="button"
              onClick={analyzeImage}
              disabled={analyzing || !previewUrl}
              className="w-full py-2.5 rounded-lg bg-sky-500 text-[#040814] font-semibold text-sm hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-400 disabled:border disabled:border-slate-700 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {analyzing ? 'Analyzing Frame...' : 'Analyze Frame with THOR Vision'}
            </button>

            {visionError && (
              <p role="alert" className="text-xs text-amber-200 bg-amber-500/10 border border-amber-400/30 rounded-lg p-3">
                {visionError}
              </p>
            )}
          </section>

          {/* THOR EARS — Voice Intelligence */}
          <section className="rounded-xl bg-[#081126] border border-sky-400/20 p-5 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  THOR Ears — Voice Intelligence
                </h2>
                <p className="text-xs font-mono text-slate-400 mt-0.5">
                  Microphone: {isListening ? 'LISTENING' : 'Off'} · Language: {speechLang}
                </p>
              </div>
              <select
                aria-label="Voice recognition language"
                value={speechLang}
                onChange={(e) => onChangeSpeechLang(e.target.value as SpeechLang)}
                className="px-2.5 py-2 rounded-lg bg-[#040918] border border-sky-400/20 text-xs text-slate-200 cursor-pointer"
              >
                <option value="tanglish">Tanglish</option>
                <option value="en-IN">English (India)</option>
                <option value="ta-IN">Tamil (தமிழ்)</option>
              </select>
            </div>

            <div className="p-4 rounded-lg bg-[#040918] border border-sky-400/15 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onToggleListening}
                  className={`px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                    isListening
                      ? 'bg-[#d4a853] text-[#080d1a]'
                      : 'bg-sky-500 text-[#040814] hover:bg-sky-400'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="w-4 h-4" aria-hidden="true" />
                      <span>Stop Mic</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" aria-hidden="true" />
                      <span>Start Listening</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    isSpeaking
                      ? onStopSpeaking()
                      : onSpeakText(
                          'Vanakkam Gokul. THOR Voice system is active and ready for your instructions.'
                        )
                  }
                  className="px-3.5 py-2.5 rounded-lg bg-[#0b1630] border border-sky-400/25 text-xs font-medium text-sky-200 flex items-center gap-1.5 cursor-pointer hover:border-sky-400/60"
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Stop TTS</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Test Voice</span>
                    </>
                  )}
                </button>
              </div>
              <VoiceWaveform active={isListening || isSpeaking} tone={isListening ? 'gold' : 'cyan'} />
            </div>

            <div>
              <p className="text-xs font-medium text-slate-300 mb-1">Latest Transcript</p>
              <p className="min-h-[44px] px-3.5 py-2.5 rounded-lg bg-[#040918] border border-sky-400/15 text-sm text-slate-200">
                {lastTranscript || 'No voice transcript captured yet.'}
              </p>
            </div>

            <div className="pt-4 border-t border-sky-400/15 space-y-3">
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Command vs. Conversation Router Tester
              </h3>
              <p className="text-xs text-slate-400">
                Test wake-word detection and intent routing without needing a microphone.
              </p>
              <input
                type="text"
                value={testPhrase}
                onChange={(e) => setTestPhrase(e.target.value)}
                aria-label="Sample voice phrase to test"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100"
              />
              <div className="p-3 rounded-lg bg-[#0b1630] border border-sky-400/15 text-xs font-mono space-y-1 text-slate-300">
                <div>
                  Classification:{' '}
                  <span className={previewIntent.isCommand ? 'text-[#d4a853]' : 'text-sky-300'}>
                    {previewIntent.isCommand ? 'Direct Command' : 'Conversational Prompt'}
                  </span>
                </div>
                <div>Action: {previewIntent.action}</div>
                <div>Response: {previewIntent.confirmationText}</div>
              </div>
              <button
                type="button"
                onClick={() => onExecuteVoiceCommand(testPhrase)}
                className="px-4 py-2 rounded-lg bg-[#0b1630] border border-sky-400/35 text-sky-200 text-xs font-semibold hover:border-sky-400 cursor-pointer"
              >
                Run Command Through THOR
              </button>
            </div>
          </section>
        </div>

        {/* Vision Observation History */}
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-slate-100">
            Observation Report History
          </h2>
          {visionReports.length === 0 ? (
            <p className="p-6 rounded-xl bg-[#081126] border border-sky-400/15 text-sm text-slate-400">
              No visual analyses recorded yet. Capture a frame or upload an image above to generate a structured observation report.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visionReports.map((rep) => (
                <article
                  key={rep.id}
                  className="p-4 rounded-xl bg-[#081126] border border-sky-400/15 space-y-3"
                >
                  <div className="text-xs font-mono text-slate-400">
                    {rep.source === 'camera' ? 'Camera Capture' : 'Image Upload'} ·{' '}
                    <span className="tabular-nums">
                      {new Date(rep.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {rep.analysis}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
