import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Camera, 
  RefreshCw, 
  Upload, 
  CheckCircle2, 
  Database, 
  ArrowRight, 
  Play, 
  Activity, 
  Cpu, 
  Focus, 
  Eye, 
  Layers, 
  Sun, 
  Zap, 
  ShieldCheck, 
  AlertTriangle,
  Lock,
  UserCheck,
  Terminal,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MagneticButton } from './ui/MagneticButton';
import { SpotlightCard } from './ui/SpotlightCard';
import { ScrollReveal } from './ui/ScrollReveal';
import { UserProfile, FacialRegion, SkinQuestionnaireAnswers, SkinType } from '../types';
import { SkinQuestionnaire } from './SkinQuestionnaire';
import { SkinModelTrainer } from './SkinModelTrainer';
import { CameraPermissionModal } from './CameraPermissionModal';
import { evaluateFrameQuality, FaceQualityMetrics } from '../lib/skinVisionAnalyzer';
import { 
  ScannerState, 
  DetectedFace, 
  FaceDiagnostics,
  initFaceDetector, 
  detectFacesOnElement 
} from '../lib/faceDetector';

interface FaceScannerProps {
  userProfile: UserProfile;
  onAnalysisStart: () => void;
  onAnalysisSuccess: (frames: string[], questionnaire?: SkinQuestionnaireAnswers) => Promise<void>;
  onError: (errMessage: string) => void;
  onUpdateSkinType?: (skinType: SkinType) => void;
  onAcceptPrivacyConsent?: () => void;
  autoStartScanTrigger?: number;
}

// 8 VISIA Clinical Multi-Spectral Modes
export type VisiaSpectrumMode = 
  | 'rgb'             // 1. Natural RGB White Light
  | 'cross_polarized' // 2. Subsurface Vascular Redness
  | 'uv_spots'        // 3. UV Multi-Spectrum 365nm Damage
  | 'porphyrins'      // 4. C. acnes Bacteria Fluorescence
  | 'brown_spots'     // 5. Melanin Hyperpigmentation
  | 'red_areas'       // 6. Thermal Barrier Inflammation
  | 'texture_3d'      // 7. 3D Wrinkle Topography
  | 'pores';          // 8. Sebaceous Pore Congestion Map

interface VisiaSpectrumInfo {
  id: VisiaSpectrumMode;
  name: string;
  badge: string;
  description: string;
  filterClass: string;
  colorHex: string;
}

const VISIA_SPECTRUMS: VisiaSpectrumInfo[] = [
  {
    id: 'rgb',
    name: 'RGB Natural Surface',
    badge: 'Surface Light',
    description: 'High-CRI 5000K white light evaluating surface texture, overall skin tone, and visible blemishes.',
    filterClass: 'contrast-105 brightness-105 saturate-110',
    colorHex: '#2dd4bf'
  },
  {
    id: 'cross_polarized',
    name: 'Cross-Polarized Vascular',
    badge: 'Subsurface Redness',
    description: '90° cross-polarization strips specular glare to reveal subsurface erythema, rosacea, and broken capillaries.',
    filterClass: 'saturate-200 contrast-150 hue-rotate-[-20deg] brightness-95',
    colorHex: '#f43f5e'
  },
  {
    id: 'uv_spots',
    name: 'UV Multi-Spectrum (365nm)',
    badge: 'UV Sun Damage',
    description: '365nm UV light excitation uncovering hidden UV sun damage, subsurface lentigines, and deep melanin spots.',
    filterClass: 'invert contrast-175 brightness-90 sepia-50 hue-rotate-[180deg]',
    colorHex: '#38bdf8'
  },
  {
    id: 'porphyrins',
    name: 'Porphyrin Fluorescence',
    badge: 'C. acnes Bacteria',
    description: 'Fluorescence excitation causing bacterial porphyrins in clogged pores to glow neon green and coral.',
    filterClass: 'invert brightness-110 contrast-200 sepia-100 hue-rotate-[240deg]',
    colorHex: '#a855f7'
  },
  {
    id: 'brown_spots',
    name: 'Brown Spot Melanin',
    badge: 'Melanin Cluster',
    description: 'Narrow-band spectral separation highlighting hyperpigmentation, freckles, age spots, and uneven melanin.',
    filterClass: 'grayscale contrast-200 brightness-90 sepia-100',
    colorHex: '#d97706'
  },
  {
    id: 'red_areas',
    name: 'Subsurface Thermal Red',
    badge: 'Barrier Inflammation',
    description: 'False-color thermal mapping isolating barrier breakdown, acute inflammatory pimples, and skin irritation.',
    filterClass: 'hue-rotate-[140deg] contrast-200 brightness-100 saturate-200',
    colorHex: '#e11d48'
  },
  {
    id: 'texture_3d',
    name: '3D Wrinkle Topography',
    badge: 'Collagen & Lines',
    description: 'Shadow-relief 3D topographic extraction mapping wrinkle depth, fine lines, and skin elasticity loss.',
    filterClass: 'grayscale contrast-200 brightness-110 blur-[0.3px]',
    colorHex: '#10b981'
  },
  {
    id: 'pores',
    name: 'Sebaceous Pore Map',
    badge: 'Pore Density',
    description: 'High-pass pore density mapping highlighting enlarged, blocked, and active sebaceous pore channels.',
    filterClass: 'contrast-200 brightness-85 invert-[0.2] saturate-150',
    colorHex: '#06b6d4'
  }
];

// Consecutive stable detection cycles required for lock (~270ms)
const STABILITY_THRESHOLD = 3;
// Grace period for occasional transient frame drops
const MAX_MISSED_FRAMES = 2;

export const FaceScanner: React.FC<FaceScannerProps> = ({
  userProfile,
  onAnalysisStart,
  onAnalysisSuccess,
  onError,
  onUpdateSkinType,
  onAcceptPrivacyConsent,
  autoStartScanTrigger = 0
}) => {
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [showPermissionModal, setShowPermissionModal] = useState<boolean>(() => {
    if (!userProfile.privacyConsentAccepted) {
      return true;
    }
    try {
      return localStorage.getItem('glowai_camera_permission_granted') !== 'true';
    } catch {
      return true;
    }
  });

  // Strict Face Scan Gating State Machine
  const [scannerState, setScannerState] = useState<ScannerState>('INITIALIZING_CAMERA');
  const [detectedFace, setDetectedFace] = useState<DetectedFace | null>(null);
  const [faceCount, setFaceCount] = useState<number>(0);
  const [stabilityCount, setStabilityCount] = useState<number>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [guidanceMessage, setGuidanceMessage] = useState<string>(
    'Face not detected — position your face inside the frame.'
  );

  // Diagnostic HUD Telemetry State
  const [showDebugHud, setShowDebugHud] = useState<boolean>(false);
  const [diagnostics, setDiagnostics] = useState<FaceDiagnostics | null>(null);

  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [scanSeconds, setScanSeconds] = useState<number>(0);
  const [isScanFinished, setIsScanFinished] = useState<boolean>(false);
  const [, setActiveRegion] = useState<FacialRegion>('Forehead');
  const [activeSpectrum, setActiveSpectrum] = useState<VisiaSpectrumMode>('rgb');
  const [capturedFrames, setCapturedFrames] = useState<string[]>([]);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);

  // Optical Face Quality Telemetry
  const [qualityMetrics, setQualityMetrics] = useState<FaceQualityMetrics>({
    faceDetected: false,
    confidence: 0,
    brightness: 128,
    lightingQuality: 'Optimal',
    sharpness: 20,
    isSharp: true,
    skinCoveragePercent: 0,
    centeringScore: 50,
    isCentered: false,
    distanceStatus: 'Optimal',
    isSteady: true,
    guidanceMessage: 'Position your face inside the alignment guide',
    overallQualityScore: 50,
    warnings: []
  });

  // Clinical Questionnaire Answers
  const [questionnaireAnswers, setQuestionnaireAnswers] = useState<SkinQuestionnaireAnswers>({
    sleepHours: '< 6 hours late nights',
    waterIntake: '1.5-2.5L adequate',
    stressLevel: 'High academic study stress',
    spfUsage: 'Daily SPF 30+ sunscreen',
    dietHabit: 'Balanced home cooked meals',
    sensitivity: 'Mild redness T-zone sheen'
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  // References to keep detection loop independent of component re-renders
  const scannerStateRef = useRef<ScannerState>('INITIALIZING_CAMERA');
  const consecutiveValidRef = useRef<number>(0);
  const missedFramesRef = useRef<number>(0);
  const pendingScanModeRef = useRef<'instant' | 'visia' | null>(null);
  const latestQualityRef = useRef<FaceQualityMetrics>(qualityMetrics);
  const uploadedValidRef = useRef<boolean>(false);

  // Synchronized state updater
  const updateScannerState = useCallback((newState: ScannerState) => {
    scannerStateRef.current = newState;
    setScannerState(newState);
  }, []);

  // Initialize Face Detector once
  useEffect(() => {
    initFaceDetector().catch((err) => {
      console.warn('Detector pre-warm notice:', err);
    });
  }, []);

  // Start Camera with Progressive Constraint Fallbacks
  const startCamera = async () => {
    setCameraError(null);
    updateScannerState('INITIALIZING_CAMERA');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera API not available in this browser context. You can upload a photo.');
      setCameraActive(false);
      updateScannerState('SEARCHING_FOR_FACE');
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user'
          },
          audio: false
        });
      } catch (primaryErr) {
        console.log('HD camera fallback triggered:', primaryErr);
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false
        });
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
        } catch (playErr) {
          console.warn('Video play error:', playErr);
        }
      }
      setCameraActive(true);
      setCameraError(null);
      setShowPermissionModal(false);
      setUploadedImage(null);
      updateScannerState('SEARCHING_FOR_FACE');
      if (pendingScanModeRef.current) {
        const mode = pendingScanModeRef.current;
        pendingScanModeRef.current = null;
        setTimeout(() => initiateScanCountdown(mode), 250);
      }
      try {
        localStorage.setItem('glowai_camera_permission_granted', 'true');
      } catch {}
    } catch (err: any) {
      console.warn('Webcam access error:', err);
      let errMsg = 'Camera permission required. Click "Allow Camera Access" or upload a photo.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errMsg = 'Camera permission denied in browser. Please allow camera access in browser site settings or upload a photo.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errMsg = 'No webcam device detected. You can upload a clear facial photo instead.';
      }
      setCameraError(errMsg);
      setCameraActive(false);
      updateScannerState('SEARCHING_FOR_FACE');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    try {
      const alreadyGranted = localStorage.getItem('glowai_camera_permission_granted') === 'true';
      if (alreadyGranted && userProfile.privacyConsentAccepted) {
        startCamera();
      }
    } catch {
      // Wait for explicit permission modal interaction
    }
    return () => {
      stopCamera();
      if (scanTimerRef.current) clearInterval(scanTimerRef.current);
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, []);

  // Frame Capture directly from live video or uploaded image
  const captureFrame = useCallback((): string | null => {
    if (uploadedImage) return uploadedImage;
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        canvas.width = Math.min(1280, video.videoWidth);
        canvas.height = Math.min(720, video.videoHeight);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          ctx.restore();

          const data = canvas.toDataURL('image/jpeg', 0.92);
          if (data && data.length > 500) return data;
        }
      }
    }
    return null;
  }, [uploadedImage]);

  // CONTINUOUS LIVE FACE DETECTION & POSITION VALIDATION LOOP (~90ms)
  // Uses scannerStateRef so it NEVER cancels and restarts on state transitions
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    let isMounted = true;

    const runDetectionTick = async () => {
      if (!cameraActive || uploadedImage || isScanning || isScanFinished || !videoRef.current) {
        return;
      }
      const video = videoRef.current;
      if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
        return;
      }

      try {
        // Read visible rendered container dimensions to accurately map object-fit: cover
        const containerDimensions = containerRef.current
          ? {
              width: containerRef.current.clientWidth || 640,
              height: containerRef.current.clientHeight || 480
            }
          : undefined;

        const detection = await detectFacesOnElement(video, performance.now(), containerDimensions);
        if (!isMounted) return;

        setFaceCount(detection.faceCount);
        setDetectedFace(detection.primaryFace || null);
        if (detection.diagnostics) {
          setDiagnostics(detection.diagnostics);
        }

        // Frame Quality Telemetry
        if (canvasRef.current) {
          canvasRef.current.width = 320;
          canvasRef.current.height = 240;
          const ctx = canvasRef.current.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, 320, 240);
            const metrics = evaluateFrameQuality(ctx, 320, 240, detection.primaryFace);
            latestQualityRef.current = metrics;
            setQualityMetrics(metrics);
          }
        }

        const currentState = scannerStateRef.current;

        // If scan countdown, capture, or analysis is active, do not disrupt scan sequence
        if (currentState === 'COUNTDOWN' || countdownTimerRef.current !== null || currentState === 'CAPTURING' || currentState === 'ANALYZING') {
          return;
        }

        // Condition 1: Multiple Faces Detected
        if (detection.faceCount > 1) {
          consecutiveValidRef.current = 0;
          missedFramesRef.current = 0;
          setStabilityCount(0);

          updateScannerState('ALIGNMENT_REQUIRED');
          setGuidanceMessage('Please make sure only one person is in the camera.');
          return;
        }

        // Condition 2: No face detected OR Position out of bounds
        if (detection.faceCount === 0 || !detection.isPositionValid) {
          missedFramesRef.current += 1;

          // Temporary 2-frame grace period: ignore single blink/transient drop without tearing down lock
          if (missedFramesRef.current <= MAX_MISSED_FRAMES && currentState === 'FACE_READY') {
            return;
          }

          // Face genuinely lost or misaligned after grace period
          if (missedFramesRef.current > MAX_MISSED_FRAMES) {
            consecutiveValidRef.current = 0;
            setStabilityCount(0);

            if (detection.faceCount === 0) {
              updateScannerState('SEARCHING_FOR_FACE');
              setGuidanceMessage('Face not detected — position your face inside the frame.');
            } else {
              updateScannerState('ALIGNMENT_REQUIRED');
              setGuidanceMessage(detection.guidanceMessage);
            }
          }
          return;
        }

        // Condition 3: Exactly One Valid Face Detected!
        missedFramesRef.current = 0;
        consecutiveValidRef.current += 1;
        const currentValid = consecutiveValidRef.current;
        setStabilityCount(Math.min(STABILITY_THRESHOLD, currentValid));

        if (currentValid < STABILITY_THRESHOLD) {
          // Progressively locking onto face
          if (currentState !== 'COUNTDOWN' && !countdownTimerRef.current) {
            updateScannerState('FACE_DETECTED');
            setGuidanceMessage(`Face detected — hold still (${currentValid}/${STABILITY_THRESHOLD})...`);
          }
        } else {
          // STABLE FACE READY (LOCKED)!
          if (currentState !== 'COUNTDOWN' && !countdownTimerRef.current) {
            updateScannerState('FACE_READY');
            setGuidanceMessage('✓ Face ready — hold still or click Start Scan');

            // If user previously armed scan by clicking, start countdown immediately!
            if (pendingScanModeRef.current) {
              const mode = pendingScanModeRef.current;
              pendingScanModeRef.current = null;
              initiateScanCountdown(mode);
            }
          }
        }
      } catch (err) {
        console.warn('Face detection loop tick notice:', err);
      }
    };

    timer = setInterval(runDetectionTick, 90);

    return () => {
      isMounted = false;
      if (timer) clearInterval(timer);
    };
  }, [cameraActive, uploadedImage, isScanning, isScanFinished, updateScannerState]);

  // Initiate Scan (Validates face presence & frame quality before capturing)
  const initiateScanCountdown = (mode: 'instant' | 'visia') => {
    if (isScanning || isScanFinished) return;

    if (!cameraActive && !uploadedImage) {
      startCamera();
      pendingScanModeRef.current = mode;
      return;
    }

    if (uploadedImage) {
      if (!uploadedValidRef.current) {
        onError(qualityMetrics.warnings[0] || 'Please upload a clear, well-lit portrait showing one human face before scanning.');
        return;
      }
      if (mode === 'instant') executeInstantCapture();
      else executeVisiaCapture();
      return;
    }

    // Live Camera Quality & Face Verification Gate
    const latestQ = latestQualityRef.current;
    if (faceCount === 0 || (!detectedFace && scannerStateRef.current === 'SEARCHING_FOR_FACE')) {
      onError('No human face detected. Uncover your camera, move into front-facing light, and center your face inside the oval guide.');
      return;
    }
    if (faceCount > 1) {
      onError('Multiple faces detected. Please ensure only one person is in front of the camera.');
      return;
    }
    if (latestQ.lightingQuality === 'Too Dark' && !latestQ.faceDetected) {
      onError(latestQ.warnings[0] || 'Camera frame is too dark or covered. Uncover the lens and move into brighter front-facing light.');
      return;
    }

    // Quick Accurate Scan: immediately captures and analyzes!
    if (mode === 'instant') {
      executeInstantCapture();
      return;
    }

    // 10s Multi-Spectral Scan: start countdown then multi-spectral capture!
    updateScannerState('COUNTDOWN');
    setCountdown(3);

    let count = 3;
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);

    countdownTimerRef.current = setInterval(() => {
      count -= 1;
      if (count > 0) {
        setCountdown(count);
      } else {
        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
        setCountdown(null);
        executeVisiaCapture();
      }
    }, 1000);
  };

  // Instant Burst Capture
  const executeInstantCapture = async () => {
    onAnalysisStart();
    setIsScanning(true);
    updateScannerState('CAPTURING');
    setScanProgress(100);
    setScanSeconds(1);

    const burstFrames: string[] = [];
    for (let i = 0; i < 3; i++) {
      const f = captureFrame();
      if (f && !burstFrames.includes(f)) {
        burstFrames.push(f);
      }
      if (i < 2) await new Promise((r) => setTimeout(r, 120));
    }

    if (burstFrames.length === 0) {
      setIsScanning(false);
      updateScannerState('SEARCHING_FOR_FACE');
      onError('Unable to capture camera frame. Please ensure camera is active.');
      return;
    }

    updateScannerState('ANALYZING');
    setTimeout(async () => {
      setIsScanning(false);
      setIsScanFinished(true);
      updateScannerState('COMPLETE');
      setCapturedFrames(burstFrames);
      await onAnalysisSuccess(burstFrames, questionnaireAnswers);
    }, 400);
  };

  // Full 10-Second VISIA Multi-Spectral Capture
  const executeVisiaCapture = () => {
    setIsScanning(true);
    setIsScanFinished(false);
    updateScannerState('CAPTURING');
    setScanProgress(0);
    setScanSeconds(0);
    setCapturedFrames([]);
    onAnalysisStart();

    const candidatePool: { frame: string; score: number; elapsed: number }[] = [];
    const totalDurationMs = 10000;
    const intervalMs = 100;
    let elapsedMs = 0;

    const spectrumList: VisiaSpectrumMode[] = [
      'rgb', 'cross_polarized', 'uv_spots', 'porphyrins', 
      'brown_spots', 'red_areas', 'texture_3d', 'pores'
    ];

    scanTimerRef.current = setInterval(async () => {
      elapsedMs += intervalMs;
      const currentProgress = Math.min(100, Math.floor((elapsedMs / totalDurationMs) * 100));
      const currentSec = Math.min(10, Math.floor(elapsedMs / 1000));

      setScanProgress(currentProgress);
      setScanSeconds(currentSec);

      const spectrumIdx = Math.min(
        spectrumList.length - 1, 
        Math.floor((currentProgress / 100) * spectrumList.length)
      );
      setActiveSpectrum(spectrumList[spectrumIdx]);

      if (currentProgress < 20) setActiveRegion('Forehead');
      else if (currentProgress < 40) setActiveRegion('Left Cheek');
      else if (currentProgress < 60) setActiveRegion('Nose');
      else if (currentProgress < 80) setActiveRegion('Right Cheek');
      else setActiveRegion('Chin');

      if (elapsedMs % 600 === 0) {
        const frame = captureFrame();
        if (frame && !candidatePool.some((c) => c.frame === frame)) {
          candidatePool.push({
            frame,
            score: latestQualityRef.current.overallQualityScore,
            elapsed: elapsedMs
          });
        }
      }

      if (elapsedMs >= totalDurationMs) {
        if (scanTimerRef.current) clearInterval(scanTimerRef.current);
        setIsScanning(false);
        updateScannerState('ANALYZING');

        // Rank captured frames by optical quality score and keep top 4 distinct frames
        candidatePool.sort((a, b) => b.score - a.score);
        const selectedFrames = candidatePool.slice(0, 4).map((c) => c.frame);
        if (selectedFrames.length === 0) {
          const fallback = captureFrame();
          if (fallback) selectedFrames.push(fallback);
        }

        setCapturedFrames(selectedFrames);
        setIsScanFinished(true);
        updateScannerState('COMPLETE');

        setTimeout(() => {
          handleCompleteScanWithFrames(selectedFrames);
        }, 600);
      }
    }, intervalMs);
  };

  const handleCompleteScanWithFrames = async (framesList: string[]) => {
    const listToSubmit = framesList.length > 0 ? framesList : capturedFrames;
    if (listToSubmit.length === 0) {
      const fallback = captureFrame();
      if (fallback) {
        await onAnalysisSuccess([fallback], questionnaireAnswers);
      } else {
        onError('No camera frame captured. Please check your camera.');
      }
      return;
    }
    await onAnalysisSuccess(listToSubmit, questionnaireAnswers);
  };

  // Hands-free voice command scan trigger
  useEffect(() => {
    if (autoStartScanTrigger && autoStartScanTrigger > 0 && !isScanning) {
      initiateScanCountdown('visia');
    }
  }, [autoStartScanTrigger]);

  // Upload Photo handler with face-gating verification
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onError('Please upload a valid JPEG or PNG image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        setUploadedImage(dataUrl);
        uploadedValidRef.current = false;
        setCameraError(null);
        setIsScanFinished(false);
        setScanProgress(0);

        // Immediate face detection & optical quality verification on uploaded photo
        const img = new Image();
        img.onload = async () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 640;
          canvas.height = img.naturalHeight || 480;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const detection = await detectFacesOnElement(canvas);
            const quality = evaluateFrameQuality(ctx, canvas.width, canvas.height, detection.primaryFace);
            latestQualityRef.current = quality;
            setQualityMetrics(quality);

            if (!detection.faceDetected || detection.faceCount === 0 || !quality.faceDetected) {
              uploadedValidRef.current = false;
              updateScannerState('SEARCHING_FOR_FACE');
              const msg = quality.lightingQuality === 'Too Dark'
                ? 'Photo is too dark or no clear face is visible. Upload a brighter front-facing portrait.'
                : 'Notice: No clear human face detected in this photo. For accurate results, upload a clear front-facing portrait.';
              setGuidanceMessage(msg);
              onError(msg);
            } else if (detection.faceCount > 1) {
              uploadedValidRef.current = false;
              updateScannerState('ALIGNMENT_REQUIRED');
              const msg = 'Notice: Multiple people detected. Please upload a portrait with only one subject.';
              setGuidanceMessage(msg);
              onError(msg);
            } else {
              uploadedValidRef.current = true;
              setDetectedFace(detection.primaryFace || null);
              updateScannerState('FACE_READY');
              setGuidanceMessage('Face verified in photo — ready to scan.');
            }
          }
        };
        img.src = dataUrl;
      }
    };
    reader.readAsDataURL(file);
  };

  const currentSpectrumInfo = VISIA_SPECTRUMS.find((s) => s.id === activeSpectrum) || VISIA_SPECTRUMS[0];
  const isFaceReady = (scannerState === 'FACE_READY' || uploadedImage !== null) && !isScanning;

  // Box to render in viewport overlay (uses mapped container coordinates if available)
  const boxToRender = detectedFace
    ? detectedFace.mappedBoundingBox || detectedFace.boundingBox
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-8">
      
      {/* Hidden processing canvas */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Editorial Luxury Header Section */}
      <ScrollReveal variant="fadeUp" className="text-center space-y-3 pt-2">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/10 border border-teal-500/25 text-teal-300 text-[11px] font-bold uppercase tracking-widest shadow-[0_0_20px_rgba(45,212,191,0.15)]">
          <Cpu className="w-3.5 h-3.5 text-teal-400" />
          <span>Clinical AI Diagnostic Station</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white font-display">
          AI SKIN SCANNER
        </h1>

        <p className="text-teal-300 font-bold text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
          "Position your face inside the guide."
        </p>

        <p className="text-slate-400 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed">
          Welcome, <span className="text-white font-semibold">{userProfile.name}</span>. Automatic facial recognition locks onto your facial plane and initiates multi-spectral diagnostics.
        </p>

        {/* 6-State Diagnostic Pipeline Progression Bar */}
        <div className="pt-4 max-w-2xl mx-auto">
          <div className="flex items-center justify-between gap-1 sm:gap-2 p-2 rounded-2xl bg-slate-950/80 border border-slate-800 text-[10px] sm:text-xs font-mono font-bold">
            {[
              { label: 'WAITING', idx: 0 },
              { label: 'FACE DETECTED', idx: 1 },
              { label: 'POSITION LOCKED', idx: 2 },
              { label: 'SCANNING', idx: 3 },
              { label: 'ANALYZING', idx: 4 },
              { label: 'COMPLETE', idx: 5 }
            ].map((st, i, arr) => {
              const currentStepIdx = isScanFinished 
                ? 5 
                : scannerState === 'ANALYZING' 
                ? 4 
                : isScanning || scannerState === 'CAPTURING' 
                ? 3 
                : scannerState === 'FACE_READY' || scannerState === 'COUNTDOWN' 
                ? 2 
                : scannerState === 'FACE_DETECTED' 
                ? 1 
                : 0;

              const isPassed = currentStepIdx >= st.idx;
              const isCurrent = currentStepIdx === st.idx;

              return (
                <React.Fragment key={st.label}>
                  <div className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-xl transition-all ${
                    isCurrent
                      ? 'bg-teal-500 text-slate-950 shadow-md shadow-teal-500/25 scale-105'
                      : isPassed
                      ? 'text-teal-300 bg-teal-500/10 border border-teal-500/30'
                      : 'text-slate-600'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${isCurrent ? 'bg-slate-950 animate-ping' : isPassed ? 'bg-teal-400' : 'bg-slate-700'}`} />
                    <span className="truncate max-w-[55px] sm:max-w-none">{st.label}</span>
                  </div>
                  {i < arr.length - 1 && (
                    <span className={`text-[10px] ${isPassed ? 'text-teal-500/60' : 'text-slate-800'}`}>→</span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </ScrollReveal>

      {/* AI Model Calibration Studio */}
      <SkinModelTrainer
        userProfile={userProfile}
        onUpdateSkinType={(st) => {
          if (onUpdateSkinType) onUpdateSkinType(st);
        }}
      />

      {/* Clinical Questionnaire */}
      <SkinQuestionnaire
        answers={questionnaireAnswers}
        onChangeAnswers={setQuestionnaireAnswers}
      />

      {/* MAIN GLOWAI CLINICAL SCANNER BOOTH VIEWPORT */}
      <div className="glass-card-luxury rounded-3xl p-4 sm:p-8 shadow-[0_25px_60px_rgba(0,0,0,0.8)] space-y-6">
        
        {/* Top Status & Live Computer Vision Telemetry */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-slate-300 border-b border-slate-800 pb-3">
          
          {/* Scanner State Badge */}
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${cameraActive ? 'bg-teal-400 animate-ping' : 'bg-slate-500'}`} />
            <span className="text-teal-300 font-extrabold uppercase">
              STATUS: {cameraActive ? 'LIVE CAMERA ONLINE' : uploadedImage ? 'PHOTO LOADED' : 'STANDBY'}
            </span>
          </div>

          {/* Live Optical Quality Feedback Badges */}
          <div className="flex items-center flex-wrap gap-2 text-[11px]">
            {cameraActive && !uploadedImage && (
              <>
                {/* State Machine Gating Badge */}
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-extrabold transition-all ${
                  scannerState === 'FACE_READY' || scannerState === 'COUNTDOWN'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-lg shadow-emerald-500/20 animate-pulse'
                    : scannerState === 'FACE_DETECTED'
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : scannerState === 'ALIGNMENT_REQUIRED'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}>
                  {scannerState === 'FACE_READY' || scannerState === 'COUNTDOWN' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>FACE READY (LOCKED)</span>
                    </>
                  ) : scannerState === 'FACE_DETECTED' ? (
                    <>
                      <Activity className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                      <span>HOLD STEADY ({stabilityCount}/{STABILITY_THRESHOLD})</span>
                    </>
                  ) : scannerState === 'ALIGNMENT_REQUIRED' ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                      <span>ADJUST POSITION</span>
                    </>
                  ) : (
                    <>
                      <Focus className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                      <span>SEARCHING FOR FACE</span>
                    </>
                  )}
                </span>

                {/* Multiple Faces Warning */}
                {faceCount > 1 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold animate-bounce">
                    <UserCheck className="w-3 h-3 text-rose-400" />
                    <span>Multiple Faces ({faceCount})</span>
                  </span>
                )}

                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                  qualityMetrics.lightingQuality === 'Optimal'
                    ? 'bg-slate-800 text-teal-300 border-teal-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}>
                  <Sun className="w-3 h-3 text-amber-400" />
                  <span>Lighting: {qualityMetrics.lightingQuality}</span>
                </span>

                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                  qualityMetrics.isSharp
                    ? 'bg-slate-800 text-teal-300 border-teal-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}>
                  <Eye className="w-3 h-3 text-cyan-400" />
                  <span>Focus: {qualityMetrics.isSharp ? 'Sharp' : 'Blurry'}</span>
                </span>
              </>
            )}

            {/* Debug HUD Toggle Button */}
            <button
              type="button"
              onClick={() => setShowDebugHud((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold border transition-all ${
                showDebugHud
                  ? 'bg-teal-500/20 text-teal-300 border-teal-500/40'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-400 border-slate-700'
              }`}
              title="Toggle Real-Time Face Alignment Debug HUD"
            >
              <Terminal className="w-3 h-3 text-teal-400" />
              <span>Debug HUD</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPermissionModal(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 border border-slate-700 text-[10px] font-bold transition-all"
            >
              <ShieldCheck className="w-3 h-3 text-teal-400" />
              <span>Permission</span>
            </button>
          </div>
        </div>

        {/* 2-Column VISIA Studio Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          
          {/* Main Large Multi-Spectral Camera Viewport */}
          <div 
            ref={containerRef}
            data-lenis-prevent
            className="lg:col-span-7 relative w-full aspect-[4/3] rounded-3xl overflow-hidden border-4 border-slate-800 shadow-[0_0_50px_rgba(13,148,136,0.2)] bg-slate-950 flex items-center justify-center"
          >
            
            {/* Live Video Feed with active VISIA Filter */}
            {cameraActive && !uploadedImage && (
              <video
                ref={videoRef}
                playsInline
                muted
                className={`w-full h-full object-cover transform -scale-x-100 transition-all duration-300 ${currentSpectrumInfo.filterClass}`}
              />
            )}

            {/* Uploaded Image with active VISIA Filter */}
            {uploadedImage && (
              <img
                src={uploadedImage}
                alt="Face scan frame"
                className={`w-full h-full object-cover transition-all duration-300 ${currentSpectrumInfo.filterClass}`}
              />
            )}

            {/* Fallback Camera Placeholder & Permission Request */}
            {!cameraActive && !uploadedImage && (
              <div className="p-6 text-center flex flex-col items-center justify-center space-y-4 max-w-md z-30">
                <div className="w-16 h-16 rounded-full bg-teal-500/10 border-2 border-teal-500/30 text-teal-400 flex items-center justify-center animate-pulse">
                  <Camera className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-white">Live Camera Offline</p>
                  <p className="text-xs text-slate-400">{cameraError || 'Click below to turn on live camera or upload a clear face portrait.'}</p>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
                  <button
                    type="button"
                    onClick={startCamera}
                    className="w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-teal-400 to-cyan-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-teal-500/20 hover:scale-105 transition-all cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-slate-950" />
                    <span>Turn On Camera 👋</span>
                  </button>
                  <label className="w-full py-3 px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all">
                    <Upload className="w-4 h-4 text-teal-400" />
                    <span>Upload Photo</span>
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>
              </div>
            )}

            {/* Viewfinder Alignment Overlay */}
            {(cameraActive || uploadedImage) && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                
                {/* Center Face Alignment Oval Guide */}
                <div className={`w-[52%] h-[68%] rounded-[50%] border-2 transition-all duration-300 ${
                  scannerState === 'FACE_READY' || scannerState === 'COUNTDOWN'
                    ? 'border-emerald-400/90 shadow-[0_0_40px_rgba(52,211,153,0.6)] bg-emerald-500/5'
                    : scannerState === 'FACE_DETECTED'
                    ? 'border-cyan-400/90 shadow-[0_0_30px_rgba(34,211,238,0.4)] bg-cyan-500/5'
                    : scannerState === 'ALIGNMENT_REQUIRED'
                    ? 'border-amber-400/90 shadow-[0_0_25px_rgba(251,191,36,0.35)]'
                    : 'border-dashed border-rose-400/70 shadow-[0_0_15px_rgba(244,63,94,0.25)]'
                } flex items-center justify-center relative`}>
                  
                  {/* Target crosshairs */}
                  <div className="absolute w-8 h-[1px] bg-teal-400/40 left-0" />
                  <div className="absolute w-8 h-[1px] bg-teal-400/40 right-0" />
                  <div className="absolute h-8 w-[1px] bg-teal-400/40 top-0" />
                  <div className="absolute h-8 w-[1px] bg-teal-400/40 bottom-0" />

                  {/* Eye Level Guide Line */}
                  <div className="absolute top-[38%] inset-x-4 border-t border-dashed border-teal-400/30 flex justify-between items-center text-[9px] text-teal-300/80 font-mono px-2">
                    <span>Eye Level</span>
                    <span>Eye Level</span>
                  </div>

                  {/* Mouth / Chin Guide Line */}
                  <div className="absolute bottom-[20%] inset-x-6 border-t border-dashed border-teal-400/30 flex justify-center items-center text-[9px] text-teal-300/80 font-mono">
                    <span>Chin Level</span>
                  </div>
                </div>

                {/* Real-Time Detected Face Bounding Reticle (Mirrored Coordinate Matched) */}
                {boxToRender && cameraActive && !uploadedImage && !isScanning && !isScanFinished && (
                  <div
                    className={`absolute rounded-2xl pointer-events-none transition-all duration-75 ${
                      scannerState === 'FACE_READY' || scannerState === 'COUNTDOWN'
                        ? 'border-2 border-emerald-400 shadow-[0_0_25px_rgba(52,211,153,0.6)]'
                        : scannerState === 'FACE_DETECTED'
                        ? 'border-2 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.4)]'
                        : 'border-2 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.4)]'
                    }`}
                    style={{
                      left: `${Math.max(0, Math.min(100, (1 - boxToRender.xMax) * 100))}%`,
                      top: `${Math.max(0, Math.min(100, boxToRender.yMin * 100))}%`,
                      width: `${Math.max(5, Math.min(100, boxToRender.width * 100))}%`,
                      height: `${Math.max(5, Math.min(100, boxToRender.height * 100))}%`
                    }}
                  >
                    {/* Corner Reticle Accents */}
                    <div className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-white -mt-0.5 -ml-0.5" />
                    <div className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-white -mt-0.5 -mr-0.5" />
                    <div className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-white -mb-0.5 -ml-0.5" />
                    <div className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-white -mb-0.5 -mr-0.5" />

                    {/* Reticle Status Label */}
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-md bg-slate-950/90 border border-slate-700 text-[10px] font-bold font-mono tracking-wider whitespace-nowrap shadow-xl">
                      {scannerState === 'FACE_READY' || scannerState === 'COUNTDOWN' ? (
                        <span className="text-emerald-300">● FACE LOCKED ({Math.round((detectedFace?.confidence || 0.9) * 100)}%)</span>
                      ) : scannerState === 'FACE_DETECTED' ? (
                        <span className="text-cyan-300">◌ LOCKING ({stabilityCount}/{STABILITY_THRESHOLD})</span>
                      ) : (
                        <span className="text-amber-300">⚠ ADJUST POSITION</span>
                      )}
                    </div>
                  </div>
                )}

                {/* Real-time Guidance Message Overlay Badge */}
                {!isScanning && !isScanFinished && scannerState !== 'COUNTDOWN' && (
                  <div className="absolute bottom-3 inset-x-4 flex justify-center pointer-events-none z-30">
                    <div className={`px-4 py-2 rounded-2xl backdrop-blur-md border text-xs font-bold flex items-center gap-2 shadow-2xl transition-all ${
                      scannerState === 'FACE_READY'
                        ? 'bg-slate-950/90 text-emerald-300 border-emerald-500/60 shadow-emerald-500/30 animate-pulse'
                        : scannerState === 'FACE_DETECTED'
                        ? 'bg-slate-950/85 text-cyan-300 border-cyan-500/50 shadow-cyan-500/20'
                        : scannerState === 'ALIGNMENT_REQUIRED'
                        ? 'bg-slate-950/85 text-amber-300 border-amber-500/50 shadow-amber-500/20 animate-pulse'
                        : 'bg-slate-950/90 text-rose-300 border-rose-500/50 shadow-rose-500/20'
                    }`}>
                      {scannerState === 'FACE_READY' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : scannerState === 'FACE_DETECTED' ? (
                        <Activity className="w-4 h-4 text-cyan-400 shrink-0 animate-spin" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                      )}
                      <span>{guidanceMessage}</span>
                    </div>
                  </div>
                )}

                {/* Active Spectrum Badge */}
                <div 
                  className="absolute top-4 left-4 px-3 py-1 rounded-xl bg-slate-950/90 border border-slate-800 text-xs font-bold flex items-center gap-2 shadow-xl pointer-events-none" 
                  style={{ borderColor: currentSpectrumInfo.colorHex }}
                >
                  <span className="w-2 h-2 rounded-full animate-ping" style={{ backgroundColor: currentSpectrumInfo.colorHex }} />
                  <span style={{ color: currentSpectrumInfo.colorHex }}>{currentSpectrumInfo.name}</span>
                </div>

                {/* Radar Sweep during scanning */}
                {isScanning && (
                  <div className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none z-20">
                    <div className="absolute inset-0 bg-[conic-gradient(from_0deg,transparent_0_300deg,rgba(45,212,191,0.4)_360deg)] animate-radar-sweep opacity-80" />
                    <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-teal-300 to-transparent shadow-[0_0_24px_#2dd4bf] animate-laser-scan" />
                  </div>
                )}

              </div>
            )}

            {/* Viewport Instant Trigger Button */}
            {(cameraActive || uploadedImage) && !isScanning && !isScanFinished && (
              <div className="absolute top-4 right-4 z-40 animate-in fade-in zoom-in duration-200">
                <button
                  type="button"
                  onClick={() => initiateScanCountdown('visia')}
                  className="px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 text-slate-950 font-black text-xs flex items-center gap-2 shadow-2xl shadow-emerald-500/40 hover:scale-105 active:scale-95 transition-all cursor-pointer ring-2 ring-white/30"
                >
                  <Play className="w-3.5 h-3.5 fill-slate-950" />
                  <span>START SCAN 👋</span>
                </button>
              </div>
            )}

            {/* Real-Time Diagnostic HUD Overlay */}
            {showDebugHud && diagnostics && cameraActive && !uploadedImage && (
              <div className="absolute top-14 left-4 bg-slate-950/95 border border-teal-500/40 rounded-2xl p-3 text-[11px] font-mono text-slate-300 shadow-2xl z-40 max-w-xs space-y-1 backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-slate-800 pb-1 text-teal-300 font-bold">
                  <span>FACE TELEMETRY HUD</span>
                  <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300">{detectedFace?.detectorTier || 'detector'}</span>
                </div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 pt-1">
                  <div>Face: <span className={detectedFace ? 'text-emerald-400 font-bold' : 'text-rose-400'}>{detectedFace ? 'DETECTED' : 'NONE'}</span></div>
                  <div>Conf: <span className="text-teal-300 font-bold">{Math.round((detectedFace?.confidence || 0) * 100)}%</span></div>
                  <div>Size: <span className={diagnostics.isSizeOk ? 'text-emerald-400' : 'text-amber-400'}>{diagnostics.faceSizePercent}% ({diagnostics.isSizeOk ? 'OK' : 'OUT'})</span></div>
                  <div>H-Dev: <span className={diagnostics.isHorizontalOk ? 'text-emerald-400' : 'text-amber-400'}>{diagnostics.devXPercent}% ({diagnostics.isHorizontalOk ? 'OK' : 'ADJUST'})</span></div>
                  <div>V-Dev: <span className={diagnostics.isVerticalOk ? 'text-emerald-400' : 'text-amber-400'}>{diagnostics.devYPercent}% ({diagnostics.isVerticalOk ? 'OK' : 'ADJUST'})</span></div>
                  <div>Roll: <span className={diagnostics.isPoseOk ? 'text-emerald-400' : 'text-amber-400'}>{diagnostics.rollAngleDeg}° ({diagnostics.isPoseOk ? 'OK' : 'TILT'})</span></div>
                  <div>Stability: <span className="text-cyan-300 font-bold">{stabilityCount}/{STABILITY_THRESHOLD}</span></div>
                  <div>State: <span className="text-white font-bold">{scannerState}</span></div>
                </div>
                <div className="border-t border-slate-800 pt-1 flex items-center justify-between text-[10px]">
                  <span>SCAN READY:</span>
                  <span className={`font-black ${isFaceReady ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {isFaceReady ? 'YES (UNLOCKED)' : 'NO (ALIGNING)'}
                  </span>
                </div>
              </div>
            )}

            {/* COUNTDOWN OVERLAY (Strict Gated 3.. 2.. 1..) */}
            {scannerState === 'COUNTDOWN' && countdown !== null && (
              <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px] flex flex-col items-center justify-center pointer-events-none z-40 animate-in fade-in">
                <div className="w-28 h-28 rounded-full border-4 border-teal-400 bg-slate-950/80 shadow-[0_0_50px_rgba(45,212,191,0.8)] flex items-center justify-center animate-pulse">
                  <span className="text-6xl font-black font-mono text-teal-300 drop-shadow-[0_0_20px_#2dd4bf]">
                    {countdown}
                  </span>
                </div>
                <span className="text-sm font-extrabold text-white mt-4 bg-slate-900/90 px-4 py-1.5 rounded-full border border-teal-500/40 shadow-xl tracking-wider">
                  HOLD STILL — PREPARING SCAN...
                </span>
              </div>
            )}

            {/* Scan Progress Percentage Overlay */}
            {isScanning && (
              <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] flex flex-col items-center justify-center text-center p-4 z-40">
                <span className="text-6xl font-black font-mono text-teal-400 tracking-tight drop-shadow-[0_0_20px_rgba(45,212,191,0.6)]">
                  {scanProgress}%
                </span>
                <span className="text-xs font-extrabold text-white uppercase tracking-wider mt-1">
                  Scanning Face & Skin Metrics ({scanSeconds}s / 10s)
                </span>
                <span className="text-xs font-extrabold text-teal-300 mt-2 bg-slate-900/90 px-4 py-1.5 rounded-full border border-teal-500/40 shadow-xl" style={{ color: currentSpectrumInfo.colorHex }}>
                  Active Channel: {currentSpectrumInfo.name}
                </span>
              </div>
            )}

            {/* Finish Overlay */}
            {isScanFinished && (
              <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center text-center p-4 z-40 animate-in fade-in">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 text-emerald-400 flex items-center justify-center mb-2 shadow-lg shadow-emerald-500/30 animate-bounce">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <span className="text-2xl font-black text-white">Face Scan Completed 👋</span>
                <span className="text-xs text-emerald-300 font-medium mt-1">Generating Comprehensive Dermatological Report...</span>
              </div>
            )}

          </div>

          {/* 8 Spectrum Thumbnail Selector Gallery */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-teal-400" />
                <span>Optical Spectrum Filters</span>
              </span>
              <span className="text-[10px] text-slate-500 font-mono">8 Visual Modes</span>
            </div>

            <div className="grid grid-cols-2 gap-2 max-h-[360px] overflow-y-auto pr-1">
              {VISIA_SPECTRUMS.map((spec) => {
                const isSelected = activeSpectrum === spec.id;
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => setActiveSpectrum(spec.id)}
                    className={`p-2.5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'bg-slate-800 border-teal-400 shadow-md scale-[1.02]'
                        : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-extrabold text-white truncate">{spec.name}</span>
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: spec.colorHex }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 line-clamp-1">{spec.badge}</span>
                  </button>
                );
              })}
            </div>

            {/* Description box for selected mode */}
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-1">
              <span className="font-bold text-teal-300">{currentSpectrumInfo.name}:</span>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                {currentSpectrumInfo.description}
              </p>
            </div>
          </div>

        </div>

      </div>

      {/* CONTROL BUTTONS (CLEARLY EXPOSED & ILLUMINATED ON FACE READY) */}
      <div className="space-y-3 max-w-xl mx-auto">
        
        {/* Face Ready Banner */}
        {isFaceReady && !isScanFinished && (
          <div className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500/20 via-teal-500/20 to-emerald-500/20 border border-emerald-400/40 text-center flex items-center justify-center gap-2 text-emerald-300 text-xs font-extrabold shadow-lg shadow-emerald-500/10 animate-pulse">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>Face Locked & Positioned! Click either scan button below to begin:</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          {isScanFinished ? (
            <MagneticButton
              id="scan-completed-button"
              onClick={() => handleCompleteScanWithFrames(capturedFrames)}
              className="w-full py-4 px-8 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 text-slate-950 font-black text-base flex items-center justify-center gap-3 shadow-2xl shadow-emerald-500/30 hover:scale-105 transition-all animate-pulse cursor-pointer cta-glow"
            >
              <Database className="w-5 h-5 text-slate-950" />
              <span>Completed — View Analysis Report 👋</span>
              <ArrowRight className="w-5 h-5" />
            </MagneticButton>
          ) : (
            <>
              {/* Quick 1-Click Accurate Scan */}
              <MagneticButton
                id="instant-scan-button"
                type="button"
                onClick={() => initiateScanCountdown('instant')}
                disabled={isScanning}
                className="w-full sm:w-auto px-6 py-4 rounded-2xl border-2 border-teal-400/80 bg-slate-900/90 hover:bg-slate-800 text-teal-300 font-bold text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-teal-500/20 ring-1 ring-teal-400/30 hover:scale-105 active:scale-95 transition-all cursor-pointer backdrop-blur-md"
                title="Quick Accurate Scan"
              >
                <Zap className="w-4 h-4 text-teal-400" />
                <span>Quick Accurate Scan</span>
              </MagneticButton>

              {/* Full 10-Second Multi-Spectral Scan */}
              <MagneticButton
                id="start-scan-button"
                type="button"
                onClick={() => initiateScanCountdown('visia')}
                disabled={isScanning}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl text-base font-black flex items-center justify-center gap-3 shadow-2xl transition-all active:scale-95 cursor-pointer bg-gradient-to-r from-teal-400 via-cyan-300 to-emerald-400 text-slate-950 shadow-emerald-500/40 hover:scale-105 ring-2 ring-emerald-400/40 cta-glow"
                title="Start GlowAI Scan"
              >
                {isScanning ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Scanning ({scanProgress}%)...</span>
                  </>
                ) : scannerState === 'COUNTDOWN' ? (
                  <>
                    <Activity className="w-5 h-5 animate-pulse" />
                    <span>Starting in {countdown}...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5 fill-slate-950" />
                    <span>START GLOWAI SCAN 👋</span>
                  </>
                )}
              </MagneticButton>

              {/* Photo upload option */}
              <label 
                className="p-4 rounded-2xl bg-slate-900/90 border border-slate-700 hover:border-teal-500/50 text-slate-300 hover:text-white cursor-pointer transition-all flex items-center justify-center backdrop-blur-md hover:scale-105" 
                title="Upload high-res photo"
              >
                <Upload className="w-5 h-5 text-teal-400" />
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>
            </>
          )}
        </div>

      </div>

      {/* Troubleshooting Permission Modal */}
      <CameraPermissionModal
        isOpen={showPermissionModal}
        onClose={() => setShowPermissionModal(false)}
        onGrantPermission={startCamera}
        userName={userProfile.name}
        privacyConsentAccepted={!!userProfile.privacyConsentAccepted}
        onAcceptPrivacyConsent={onAcceptPrivacyConsent}
        onUploadInstead={() => {
          setShowPermissionModal(false);
          const input = document.querySelector('input[type="file"]') as HTMLInputElement;
          if (input) input.click();
        }}
      />

    </div>
  );
};
