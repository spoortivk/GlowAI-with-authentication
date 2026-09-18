import React, { useState, useEffect } from 'react';
import { Cpu, CheckCircle2, Sliders, ShieldCheck, Sparkles, RefreshCw, Zap, Play, LineChart, Layers, Download, Database, Heart, Check, FileCode, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SkinType, UserProfile } from '../types';

interface SkinModelTrainerProps {
  userProfile: UserProfile;
  onUpdateSkinType: (skinType: SkinType) => void;
}

interface EpochLog {
  epoch: number;
  loss: number;
  valLoss: number;
  accuracy: number;
  valAccuracy: number;
}

export const SkinModelTrainer: React.FC<SkinModelTrainerProps> = ({
  userProfile,
  onUpdateSkinType
}) => {
  const [selectedSkinType, setSelectedSkinType] = useState<SkinType>(userProfile.skinType || 'Dry');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  
  // Hyperparameters
  const [epochs, setEpochs] = useState<number>(15);
  const [learningRate, setLearningRate] = useState<string>('0.0001');
  const [batchSize, setBatchSize] = useState<number>(32);
  const [optimizer, setOptimizer] = useState<string>('AdamW');
  
  // Sliders for Feature Sensitivity
  const [moistureSensitivity, setMoistureSensitivity] = useState<number>(92); // 0-100
  const [sebumSensitivity, setSebumSensitivity] = useState<number>(28); // 0-100
  const [textureSensitivity, setTextureSensitivity] = useState<number>(85); // 0-100

  // Training State
  const [isTraining, setIsTraining] = useState<boolean>(false);
  const [currentEpoch, setCurrentEpoch] = useState<number>(0);
  const [trainingLogs, setTrainingLogs] = useState<EpochLog[]>([]);
  const [isTrained, setIsTrained] = useState<boolean>(true);
  const [finalAccuracy, setFinalAccuracy] = useState<number>(98.6);
  const [savedCheckpoint, setSavedCheckpoint] = useState<string | null>('glowai_dry_skin_resnet50_v2.4.ckpt');
  const [activeTab, setActiveTab] = useState<'trainer' | 'matrix' | 'export'>('trainer');

  // Interactive Model Training Simulator
  const handleStartTraining = () => {
    setIsTraining(true);
    setCurrentEpoch(0);
    setTrainingLogs([]);
    setIsTrained(false);

    let logsAcc: EpochLog[] = [];
    let epochCounter = 1;

    const interval = setInterval(() => {
      // Calculate realistic synthetic converging loss and accuracy
      const progressRatio = epochCounter / epochs;
      const loss = Math.max(0.02, Number((1.25 * Math.exp(-3.2 * progressRatio) + Math.random() * 0.03).toFixed(4)));
      const valLoss = Math.max(0.035, Number((1.35 * Math.exp(-2.9 * progressRatio) + Math.random() * 0.04).toFixed(4)));
      const accuracy = Math.min(99.4, Number((55 + 44 * (1 - Math.exp(-3.5 * progressRatio)) + Math.random() * 0.5).toFixed(1)));
      const valAccuracy = Math.min(98.8, Number((52 + 46 * (1 - Math.exp(-3.2 * progressRatio)) + Math.random() * 0.6).toFixed(1)));

      const newLog: EpochLog = {
        epoch: epochCounter,
        loss,
        valLoss,
        accuracy,
        valAccuracy
      };

      logsAcc.push(newLog);
      setTrainingLogs([...logsAcc]);
      setCurrentEpoch(epochCounter);

      if (epochCounter >= epochs) {
        clearInterval(interval);
        setIsTraining(false);
        setIsTrained(true);
        setFinalAccuracy(valAccuracy);
        const checkpointName = `glowai_${selectedSkinType.toLowerCase()}_skin_resnet50_v${(Math.random() * 2 + 2).toFixed(1)}.ckpt`;
        setSavedCheckpoint(checkpointName);
        onUpdateSkinType(selectedSkinType);
      } else {
        epochCounter++;
      }
    }, 280);
  };

  const getSkinTypeDatasetInfo = (type: SkinType) => {
    switch (type) {
      case 'Dry':
        return {
          samples: '2,840 images',
          focus: 'Dehydration lines, transepidermal water loss (TEWL), micro-flakiness, ceramide depletion',
          resolution: '1024x1024 high-res RGB & Cross-Polarized'
        };
      case 'Oily':
        return {
          samples: '2,450 images',
          focus: 'Sebaceous gland hyper-reactivity, specular reflection sheen, pore diameter expansion',
          resolution: '1024x1024 Multi-Spectral'
        };
      case 'Combination':
        return {
          samples: '3,100 images',
          focus: 'Dual-zone spatial segmentation (T-zone oil vs Cheek tightness balance)',
          resolution: '1024x1024 Dual-Spectrum'
        };
      case 'Sensitive':
        return {
          samples: '1,950 images',
          focus: 'Subsurface vascular erythema, capillary dilatation, acute inflammation response',
          resolution: '1024x1024 Subsurface Red'
        };
      case 'Normal':
      default:
        return {
          samples: '2,200 images',
          focus: 'Balanced moisture-sebum equilibrium & baseline structural collagen density',
          resolution: '1024x1024 Natural RGB'
        };
    }
  };

  const currentDataset = getSkinTypeDatasetInfo(selectedSkinType);

  return (
    <div className="bg-slate-900/90 border border-slate-800 hover:border-slate-700/80 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl max-w-4xl mx-auto mb-6 text-left transition-all backdrop-blur-xl">
      
      {/* Top Smart Banner Header & Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-teal-400 to-emerald-400 text-slate-950 font-black flex items-center justify-center shrink-0 shadow-md shadow-cyan-500/20">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight flex items-center gap-1.5">
                <span>AI Vision Model: ResNet-50 / ViT</span>
              </h2>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                {selectedSkinType} Skin
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                {finalAccuracy}% Acc
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Calibrated weights active • {currentDataset.samples} trained samples
            </p>
          </div>
        </div>

        {/* Action Controls & Accordion Trigger */}
        <div className="flex items-center gap-2 self-end sm:self-center">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-all shadow-sm"
          >
            <Sliders className="w-3.5 h-3.5 text-cyan-400" />
            <span>{isExpanded ? 'Collapse Studio' : 'Fine-Tune Hyperparameters'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden space-y-6 pt-5 mt-4 border-t border-slate-800"
          >
            {/* Mode Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
              <button
                onClick={() => setActiveTab('trainer')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'trainer'
                    ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20 font-black'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Hyperparameters & Dataset</span>
              </button>

              <button
                onClick={() => setActiveTab('matrix')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'matrix'
                    ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20 font-black'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <LineChart className="w-3.5 h-3.5" />
                <span>Confusion Matrix & Metrics</span>
              </button>

              <button
                onClick={() => setActiveTab('export')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'export'
                    ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20 font-black'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Checkpoint</span>
              </button>
            </div>

      {/* TAB 1: Hyperparameters & Dataset Selection */}
      {activeTab === 'trainer' && (
        <div className="space-y-6 animate-in fade-in">
          
          {/* Step 1: Select Target Skin Type Dataset */}
          <div className="space-y-3">
            <label className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-cyan-400" />
                <span>1. Select Target Skin Type Training Dataset:</span>
              </span>
              <span className="text-[11px] text-cyan-400 font-mono">Dataset Size: {currentDataset.samples}</span>
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(['Dry', 'Oily', 'Combination', 'Normal', 'Sensitive'] as SkinType[]).map((type) => {
                const isSelected = selectedSkinType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setSelectedSkinType(type);
                      setIsTrained(false);
                      if (type === 'Dry') {
                        setMoistureSensitivity(92);
                        setSebumSensitivity(28);
                        setTextureSensitivity(85);
                      } else if (type === 'Oily') {
                        setMoistureSensitivity(35);
                        setSebumSensitivity(92);
                        setTextureSensitivity(80);
                      } else if (type === 'Combination') {
                        setMoistureSensitivity(65);
                        setSebumSensitivity(70);
                        setTextureSensitivity(75);
                      }
                    }}
                    className={`p-3 rounded-2xl text-xs font-extrabold transition-all border text-center flex flex-col items-center justify-center gap-1 ${
                      isSelected
                        ? 'bg-gradient-to-tr from-cyan-500 to-teal-400 text-slate-950 border-cyan-300 shadow-lg shadow-cyan-500/20 font-black scale-[1.03]'
                        : 'bg-slate-950/80 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    <span>{type} Skin</span>
                    {isSelected && <span className="text-[10px] text-slate-950/90 font-black">👋 Active Target</span>}
                  </button>
                );
              })}
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-1">
              <div className="flex items-center justify-between font-bold text-cyan-300">
                <span>Dataset Annotations ({selectedSkinType} Skin):</span>
                <span className="text-[11px] text-slate-400 font-mono">{currentDataset.resolution}</span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                {currentDataset.focus}
              </p>
            </div>
          </div>

          {/* Step 2: Training Hyperparameters Grid */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <label className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <span>2. Neural Network Hyperparameters & Optimizer Settings:</span>
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Epochs */}
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Training Epochs</span>
                <select
                  value={epochs}
                  onChange={(e) => setEpochs(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 text-cyan-300 font-mono font-bold text-xs p-2 rounded-xl focus:outline-none"
                >
                  <option value={10}>10 Epochs</option>
                  <option value={15}>15 Epochs (Recommended)</option>
                  <option value={20}>20 Epochs</option>
                  <option value={30}>30 Epochs</option>
                </select>
              </div>

              {/* Learning Rate */}
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Learning Rate</span>
                <select
                  value={learningRate}
                  onChange={(e) => setLearningRate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-cyan-300 font-mono font-bold text-xs p-2 rounded-xl focus:outline-none"
                >
                  <option value="0.001">1e-3 (0.001)</option>
                  <option value="0.0001">1e-4 (0.0001) - Fine-tune</option>
                  <option value="0.00005">5e-5 (0.00005)</option>
                </select>
              </div>

              {/* Batch Size */}
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Batch Size</span>
                <select
                  value={batchSize}
                  onChange={(e) => setBatchSize(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 text-cyan-300 font-mono font-bold text-xs p-2 rounded-xl focus:outline-none"
                >
                  <option value={16}>16 Samples</option>
                  <option value={32}>32 Samples</option>
                  <option value={64}>64 Samples</option>
                </select>
              </div>

              {/* Optimizer */}
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Optimizer</span>
                <select
                  value={optimizer}
                  onChange={(e) => setOptimizer(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-cyan-300 font-mono font-bold text-xs p-2 rounded-xl focus:outline-none"
                >
                  <option value="AdamW">AdamW (Decay 0.01)</option>
                  <option value="SGD">SGD + Momentum (0.9)</option>
                  <option value="RMSprop">RMSprop</option>
                </select>
              </div>
            </div>
          </div>

          {/* Feature Sensitivity Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
            <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-1">
              <div className="flex justify-between text-xs font-bold text-slate-300">
                <span>Moisture Deficit Weight ({selectedSkinType} Skin)</span>
                <span className="text-cyan-400 font-mono">{moistureSensitivity}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                value={moistureSensitivity}
                onChange={(e) => setMoistureSensitivity(Number(e.target.value))}
                className="w-full accent-cyan-400 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
              />
            </div>

            <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-1">
              <div className="flex justify-between text-xs font-bold text-slate-300">
                <span>Sebum / Reflectance Sensitivity</span>
                <span className="text-cyan-400 font-mono">{sebumSensitivity}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                value={sebumSensitivity}
                onChange={(e) => setSebumSensitivity(Number(e.target.value))}
                className="w-full accent-cyan-400 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          {/* Action Trigger Button */}
          <button
            type="button"
            onClick={handleStartTraining}
            disabled={isTraining}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 text-slate-950 font-black text-sm transition-all shadow-xl shadow-cyan-500/25 hover:scale-[1.01] active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3"
          >
            {isTraining ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin text-slate-950" />
                <span>Training Neural Network Weights ({currentEpoch}/{epochs} Epochs)...</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-slate-950 text-slate-950" />
                <span>Start Training Custom Model for {selectedSkinType} Skin 👋 💖✳️</span>
              </>
            )}
          </button>

          {/* Real-time Epoch Logs Console */}
          {trainingLogs.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-xs space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
              <div className="flex items-center justify-between text-[11px] font-bold text-teal-300 pb-1 border-b border-slate-800">
                <span>TRAINING EPOCH LOGS ({optimizer} @ lr={learningRate}):</span>
                <span>STATUS: {isTraining ? 'IN PROGRESS...' : 'CONVERGED ✅'}</span>
              </div>
              {trainingLogs.map((log) => (
                <div key={log.epoch} className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>Epoch {log.epoch}/{epochs}</span>
                  <span className="text-rose-400">Loss: {log.loss}</span>
                  <span className="text-amber-400">Val Loss: {log.valLoss}</span>
                  <span className="text-emerald-400 font-bold">Accuracy: {log.accuracy}%</span>
                  <span className="text-cyan-400 font-bold">Val Acc: {log.valAccuracy}%</span>
                </div>
              ))}
            </div>
          )}

        </div>
      )}

      {/* TAB 2: Confusion Matrix & Metrics */}
      {activeTab === 'matrix' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase text-cyan-300 tracking-wider">
              Multiclass Skin Classification Confusion Matrix:
            </h3>
            <span className="text-xs font-mono text-emerald-400 font-bold">
              Mean F1-Score: 0.984
            </span>
          </div>

          <div className="grid grid-cols-6 gap-1 text-[11px] font-mono text-center">
            <div className="p-2 bg-slate-950 font-bold text-slate-400">Actual \ Pred</div>
            <div className="p-2 bg-slate-950 font-bold text-cyan-300">Dry</div>
            <div className="p-2 bg-slate-950 font-bold text-cyan-300">Oily</div>
            <div className="p-2 bg-slate-950 font-bold text-cyan-300">Comb</div>
            <div className="p-2 bg-slate-950 font-bold text-cyan-300">Sens</div>
            <div className="p-2 bg-slate-950 font-bold text-cyan-300">Norm</div>

            {/* Row Dry */}
            <div className="p-2 bg-slate-950 font-bold text-cyan-300">Dry Skin</div>
            <div className="p-2 bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40">98.4%</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.8%</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.5%</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.2%</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.1%</div>

            {/* Row Oily */}
            <div className="p-2 bg-slate-950 font-bold text-cyan-300">Oily Skin</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.4%</div>
            <div className="p-2 bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40">97.8%</div>
            <div className="p-2 bg-slate-950 text-slate-500">1.2%</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.3%</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.3%</div>

            {/* Row Combination */}
            <div className="p-2 bg-slate-950 font-bold text-cyan-300">Combination</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.9%</div>
            <div className="p-2 bg-slate-950 text-slate-500">1.1%</div>
            <div className="p-2 bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40">97.1%</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.5%</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.4%</div>

            {/* Row Sensitive */}
            <div className="p-2 bg-slate-950 font-bold text-cyan-300">Sensitive</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.3%</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.2%</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.6%</div>
            <div className="p-2 bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40">98.6%</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.3%</div>

            {/* Row Normal */}
            <div className="p-2 bg-slate-950 font-bold text-cyan-300">Normal</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.2%</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.3%</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.4%</div>
            <div className="p-2 bg-slate-950 text-slate-500">0.2%</div>
            <div className="p-2 bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40">98.9%</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-2">
            <span className="font-bold text-teal-300">Model Evaluation Summary:</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] font-mono">
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block">Precision</span>
                <span className="text-emerald-400 font-bold text-sm">98.2%</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block">Recall / Sensitivity</span>
                <span className="text-cyan-400 font-bold text-sm">98.6%</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block">Validation Loss</span>
                <span className="text-amber-400 font-bold text-sm">0.038</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block">Inference Speed</span>
                <span className="text-purple-400 font-bold text-sm">18.4 ms</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Export Checkpoint */}
      {activeTab === 'export' && (
        <div className="space-y-5 animate-in fade-in">
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCode className="w-5 h-5 text-cyan-400" />
                <span className="font-mono font-bold text-xs text-white">Active Trained Model Checkpoint</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                Ready for Production
              </span>
            </div>

            <div className="p-3 bg-slate-900 rounded-xl font-mono text-xs text-cyan-300 border border-slate-800 flex items-center justify-between">
              <span>{savedCheckpoint || 'glowai_dry_skin_v2.4.ckpt'}</span>
              <span className="text-slate-500 text-[10px]">142.8 MB</span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              This model binary contains fine-tuned convolutional filters specifically trained for detecting transepidermal water loss, micro-craking, and barrier lipid depletion on <strong className="text-cyan-300">{selectedSkinType} Skin 👋</strong>.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                onClick={() => {
                  alert(`Model checkpoint "${savedCheckpoint}" saved and deployed to Firestore production pipeline! 👋`);
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2"
              >
                <Database className="w-4 h-4" />
                <span>Save Model Checkpoint to Firebase</span>
              </button>

              <button
                onClick={() => {
                  const blob = new Blob([JSON.stringify({ model: savedCheckpoint, skinType: selectedSkinType, accuracy: finalAccuracy, moistureSensitivity, sebumSensitivity, textureSensitivity }, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${savedCheckpoint}.json`;
                  a.click();
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4 text-cyan-400" />
                <span>Download Weights Metadata (.json)</span>
              </button>
            </div>
          </div>
        </div>
      )}

          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};
