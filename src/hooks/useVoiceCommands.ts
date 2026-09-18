import { useState, useEffect, useRef, useCallback } from 'react';

export interface VoiceCommandOptions {
  onNavigateTab: (tab: 'scan' | 'report' | 'history' | 'chat' | 'hardware') => void;
  onStartScan: () => void;
  onOpenShop?: () => void;
  onOpenProfile?: () => void;
  onShowHelp?: () => void;
  hasReport?: boolean;
}

export interface VoiceCommandState {
  isSupported: boolean;
  isListening: boolean;
  transcript: string;
  lastCommand: string | null;
  statusMessage: string;
  toggleListening: () => void;
  startListening: () => void;
  stopListening: () => void;
}

// Simple Web Audio chime synthesizer for audio feedback with auto-resume
function playVoiceChime(type: 'success' | 'start' | 'error' = 'success') {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === 'start') {
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'success') {
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.setValueAtTime(880, now + 0.1); // A5
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else {
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.setValueAtTime(200, now + 0.1);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    }
  } catch {
    // Audio synthesis fallback silent
  }
}

// Text to speech notification with error protection
function speakFeedback(text: string) {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      utterance.volume = 0.8;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Fallback
    }
  }
}

export function useVoiceCommands({
  onNavigateTab,
  onStartScan,
  onOpenShop,
  onOpenProfile,
  onShowHelp,
  hasReport = true
}: VoiceCommandOptions): VoiceCommandState {
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [lastCommand, setLastCommand] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('Ready for voice commands');

  const recognitionRef = useRef<any>(null);
  const shouldListenRef = useRef<boolean>(false);
  const restartTimerRef = useRef<any>(null);

  // Check speech recognition support
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSupported(true);
    } else {
      setIsSupported(false);
      setStatusMessage('Voice recognition is best supported in Google Chrome, Edge, and Safari.');
    }
  }, []);

  const processCommand = useCallback(
    (rawText: string) => {
      const text = rawText.trim().toLowerCase();
      setTranscript(rawText);

      // 0. Lenisa / Laneige Luxury Brand Voice Command
      if (
        text.includes('lenisa') ||
        text.includes('laneige') ||
        text.includes('lip sleeping mask') ||
        text.includes('water bank') ||
        text.includes('ಲೆನಿಸಾ') ||
        text.includes('लेनिस') ||
        text.includes('లేనిసా') ||
        text.includes('லெனிசா')
      ) {
        setLastCommand('Open Lenisa Products');
        setStatusMessage('Opening Lenisa Luxury Skincare Collection...');
        playVoiceChime('success');
        speakFeedback('Opening Lenisa Skincare');
        if (onOpenShop) onOpenShop();
        return true;
      }

      // 1. Hands-free Scan Execution
      if (
        text.includes('start scan') ||
        text.includes('begin scan') ||
        text.includes('take scan') ||
        text.includes('capture face') ||
        text.includes('scan now') ||
        text.includes('run scan') ||
        text.includes('quick scan') ||
        text.includes('ಸ್ಕ್ಯಾನ್ ಶುರು') ||
        text.includes('स्कॅन सुरू') ||
        text.includes('స్కాన్ చేయి') ||
        text.includes('ஸ்கேன் செய்')
      ) {
        setLastCommand('Start Scan');
        setStatusMessage('Starting hands-free skin scan...');
        playVoiceChime('success');
        speakFeedback('Starting skin scan');
        onNavigateTab('scan');
        setTimeout(() => {
          onStartScan();
        }, 400);
        return true;
      }

      // 2. Navigation: History Tab
      if (
        text.includes('history') ||
        text.includes('past scan') ||
        text.includes('previous scan') ||
        text.includes('timeline') ||
        text.includes('ಹಿಸ್ಟರಿ') ||
        text.includes('ಇತಿಹಾಸ') ||
        text.includes('इतिहास') ||
        text.includes('చరిత్ర')
      ) {
        setLastCommand('Go to History');
        setStatusMessage('Navigated to History view');
        playVoiceChime('success');
        speakFeedback('Opening history');
        onNavigateTab('history');
        return true;
      }

      // 3. Navigation: Scanner Tab
      if (
        text.includes('go to scan') ||
        text.includes('open scan') ||
        text.includes('scanner') ||
        text.includes('camera') ||
        text.includes('face scan') ||
        text.includes('ಸ್ಕ್ಯಾನರ್')
      ) {
        setLastCommand('Go to Scanner');
        setStatusMessage('Navigated to Scanner');
        playVoiceChime('success');
        speakFeedback('Opening scanner');
        onNavigateTab('scan');
        return true;
      }

      // 4. Navigation: Report Tab
      if (
        text.includes('report') ||
        text.includes('result') ||
        text.includes('diagnosis') ||
        text.includes('analysis') ||
        text.includes('ವರದಿ') ||
        text.includes('ರಿಪೋರ್ಟ್') ||
        text.includes('रिपोर्ट')
      ) {
        if (hasReport) {
          setLastCommand('Go to Report');
          setStatusMessage('Navigated to Latest Report');
          playVoiceChime('success');
          speakFeedback('Opening report');
          onNavigateTab('report');
        } else {
          setLastCommand('No Report Available');
          setStatusMessage('No active report. Please perform a scan first.');
          playVoiceChime('error');
          speakFeedback('No active report available yet');
        }
        return true;
      }

      // 5. Navigation: Chatbot / Glow Assistant
      if (
        text.includes('assistant') ||
        text.includes('chat') ||
        text.includes('bot') ||
        text.includes('glow assistant') ||
        text.includes('ask glow') ||
        text.includes('ಚಾಟ್') ||
        text.includes('ಸಹಾಯಕ') ||
        text.includes('गप्पा') ||
        text.includes('సంభాషణ')
      ) {
        setLastCommand('Go to Assistant');
        setStatusMessage('Opening Glow Assistant');
        playVoiceChime('success');
        speakFeedback('Opening Glow Assistant');
        onNavigateTab('chat');
        return true;
      }

      // 6. Navigation: Hardware & Science
      if (
        text.includes('hardware') ||
        text.includes('science') ||
        text.includes('engine') ||
        text.includes('spectroscopy') ||
        text.includes('blueprint') ||
        text.includes('avr')
      ) {
        setLastCommand('Go to Science');
        setStatusMessage('Navigated to GlowAI Engine Architecture');
        playVoiceChime('success');
        speakFeedback('Opening GlowAI Science & Engine');
        onNavigateTab('hardware');
        return true;
      }

      // Navigation: Creator Mode inside Glowbot AI Chatbot
      if (
        text.includes('creator') ||
        text.includes('studio') ||
        text.includes('video') ||
        text.includes('youtube') ||
        text.includes('shorts') ||
        text.includes('make video') ||
        text.includes('create video')
      ) {
        setLastCommand('Open AI Chatbot (Creator)');
        setStatusMessage('Navigated to Glowbot AI Chatbot (Creator Mode ready)');
        playVoiceChime('success');
        speakFeedback('Opening Glowbot for Video Creation');
        onNavigateTab('chat');
        return true;
      }

      // 7. Navigation: Shop / Products / Cart
      if (
        (text.includes('shop') || text.includes('product') || text.includes('cart') || text.includes('शाप') || text.includes('ಶಾಪ್') || text.includes('कार्ट') || text.includes('orders')) &&
        onOpenShop
      ) {
        setLastCommand('Open Shop & Cart');
        setStatusMessage('Opening Glow Shop & Cart');
        playVoiceChime('success');
        speakFeedback('Opening shop');
        onOpenShop();
        return true;
      }

      // 8. Navigation: User Profile
      if (
        (text.includes('profile') || text.includes('account') || text.includes('user') || text.includes('ಪ್ರೊಫೈಲ್') || text.includes('खाते')) &&
        onOpenProfile
      ) {
        setLastCommand('Open Profile');
        setStatusMessage('Opening User Profile');
        playVoiceChime('success');
        speakFeedback('Opening profile');
        onOpenProfile();
        return true;
      }

      // 9. Help & Commands
      if (
        (text.includes('help') || text.includes('command') || text.includes('what can i say') || text.includes('मदत') || text.includes('ಸಹಾಯ')) &&
        onShowHelp
      ) {
        setLastCommand('Show Help');
        setStatusMessage('Opening Voice Command Guide');
        playVoiceChime('success');
        speakFeedback('Showing voice commands');
        onShowHelp();
        return true;
      }

      // Fallback: unrecognized phrase
      setStatusMessage(`Heard: "${rawText}" (Try "Start Scan", "Open Shop", "Show Lenisa")`);
      return false;
    },
    [onNavigateTab, onStartScan, onOpenShop, onOpenProfile, onShowHelp, hasReport]
  );

  const startListening = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setStatusMessage('Speech recognition requires Chrome, Edge, or Safari.');
      setIsListening(false);
      return;
    }

    try {
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
      }
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      let recognitionLang = 'en-IN';
      try {
        const stored = localStorage.getItem('glowai_chat_language');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.code && parsed.code !== 'auto') {
            recognitionLang = parsed.code;
          }
        }
      } catch {}
      recognition.lang = recognitionLang;

      recognition.onstart = () => {
        setIsListening(true);
        shouldListenRef.current = true;
        setStatusMessage("Listening... Say 'Start Scan', 'Open Shop', or 'Lenisa'");
        playVoiceChime('start');
      };

      recognition.onresult = (event: any) => {
        const lastResultIndex = event.results.length - 1;
        const speechTranscript = event.results[lastResultIndex][0].transcript;
        if (speechTranscript) {
          processCommand(speechTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition status:', event.error);
        if (event.error === 'not-allowed') {
          setStatusMessage('Microphone access blocked. Please allow mic in browser address bar.');
          setIsListening(false);
          shouldListenRef.current = false;
        } else if (event.error === 'no-speech') {
          setStatusMessage('Listening... (Say "Start Scan" or "Open Shop")');
        } else if (event.error === 'network') {
          setStatusMessage('Speech recognition network retry...');
        } else {
          setStatusMessage(`Speech note: ${event.error}`);
        }
      };

      recognition.onend = () => {
        // Debounced safe auto-restart to prevent InvalidStateError
        if (shouldListenRef.current) {
          restartTimerRef.current = setTimeout(() => {
            if (shouldListenRef.current) {
              try {
                recognition.start();
              } catch {
                // If restarting is in progress
              }
            }
          }, 350);
        } else {
          setIsListening(false);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: any) {
      console.error('Failed to start speech recognition:', err);
      setStatusMessage('Microphone listener starting error.');
      setIsListening(false);
      shouldListenRef.current = false;
    }
  }, [processCommand]);

  const stopListening = useCallback(() => {
    shouldListenRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Safe catch
      }
    }
    setIsListening(false);
    setStatusMessage('Voice recognition paused.');
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Safe catch
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    transcript,
    lastCommand,
    statusMessage,
    toggleListening,
    startListening,
    stopListening
  };
}
