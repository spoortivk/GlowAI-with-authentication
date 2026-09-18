import React, { useState } from 'react';
import { Cpu, Zap, Lightbulb, Camera, ShieldCheck, Layers, Settings, FileText, CheckCircle2, Sliders, ArrowRight, Activity, Terminal } from 'lucide-react';

export const HardwareBlueprint: React.FC = () => {
  const [activeChannel, setActiveChannel] = useState<'rgb' | 'polarized' | 'uv' | 'ir'>('polarized');

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-10 text-slate-100">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 border border-teal-500/30 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/10 rounded-full blur-[100px] pointer-events-none" />
        
        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-black uppercase tracking-wider">
            <Cpu className="w-4 h-4 text-teal-400" />
            <span>Hardware Engineering Specification & IoT Blueprint</span>
          </div>
          
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Clinical-Grade Multi-Spectral <span className="text-teal-400">Skin Analysis Booth</span>
          </h1>
          
          <p className="text-slate-300 text-sm sm:text-base max-w-3xl leading-relaxed">
            Planning to build a physical skin diagnostic device? Here is the complete hardware specification, optics setup, multi-spectrum LED strobe array, microcontroller wiring schematic, and bill of materials (BOM) to build a professional-grade GlowAI physical booth!
          </p>
        </div>
      </div>

      {/* 4 Core Pillars Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-xl backdrop-blur-md">
          <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center font-bold">
            <Camera className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-base text-white">1. Optics & Sensor</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Sony IMX519 16MP / Pi Camera Module 3 with motorized autofocus lens & anti-glare multi-coated optical glass.
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-xl backdrop-blur-md">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 flex items-center justify-center font-bold">
            <Zap className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-base text-white">2. Multi-Spectral LEDs</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            4-Channel Strobe Array: 5000K White (CRI 95+), 90° Cross-Polarized Ring, 365nm UV LEDs & 850nm Near-IR.
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-xl backdrop-blur-md">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold">
            <Cpu className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-base text-white">3. Edge Microcontroller</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Raspberry Pi 5 (8GB) or Jetson Nano running ESP32-S3 PWM LED strobe sequence & OpenCV multi-frame capture.
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-xl backdrop-blur-md">
          <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400 flex items-center justify-center font-bold">
            <Layers className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-base text-white">4. Booth Enclosure</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Light-tight matte black hood with silicone chin-rest fixture, 10.1" touch screen & ambient lux isolation.
          </p>
        </div>

      </div>

      {/* Interactive Multi-Spectral Channel Simulator */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-teal-400" />
              <span>Multi-Spectral Strobe Channel Architecture</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Test how each hardware lighting channel isolates different facial skin layers:
            </p>
          </div>
          
          <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
            <button
              onClick={() => setActiveChannel('rgb')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeChannel === 'rgb' ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              RGB Natural Light
            </button>
            <button
              onClick={() => setActiveChannel('polarized')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeChannel === 'polarized' ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Cross-Polarized
            </button>
            <button
              onClick={() => setActiveChannel('uv')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeChannel === 'uv' ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              365nm UV Spectrum
            </button>
            <button
              onClick={() => setActiveChannel('ir')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeChannel === 'ir' ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              850nm Near-IR
            </button>
          </div>
        </div>

        {/* Channel Details Display */}
        {activeChannel === 'rgb' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-950 p-5 rounded-2xl border border-slate-800 text-xs">
            <div className="space-y-1">
              <span className="text-teal-400 font-bold uppercase">LED Hardware Spec</span>
              <p className="text-slate-300 font-mono">4x White High-CRI (95+) 5000K Surface LEDs</p>
            </div>
            <div className="space-y-1">
              <span className="text-teal-400 font-bold uppercase">Target Skin Diagnostic</span>
              <p className="text-slate-300">Surface texture, open pore density, acne blemishes & fine lines</p>
            </div>
            <div className="space-y-1">
              <span className="text-teal-400 font-bold uppercase">Strobe Timing</span>
              <p className="text-slate-300 font-mono">Trigger Pulse: 150ms @ 12V 500mA</p>
            </div>
          </div>
        )}

        {activeChannel === 'polarized' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-950 p-5 rounded-2xl border border-slate-800 text-xs">
            <div className="space-y-1">
              <span className="text-teal-400 font-bold uppercase">LED Hardware Spec</span>
              <p className="text-slate-300 font-mono">Linear Polarizing Filter Film @ 90° Cross Angle</p>
            </div>
            <div className="space-y-1">
              <span className="text-teal-400 font-bold uppercase">Target Skin Diagnostic</span>
              <p className="text-slate-300">Strips surface glare to reveal subsurface vascular redness, erythema & broken capillaries</p>
            </div>
            <div className="space-y-1">
              <span className="text-teal-400 font-bold uppercase">Strobe Timing</span>
              <p className="text-slate-300 font-mono">Trigger Pulse: 200ms @ 12V 800mA</p>
            </div>
          </div>
        )}

        {activeChannel === 'uv' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-950 p-5 rounded-2xl border border-slate-800 text-xs">
            <div className="space-y-1">
              <span className="text-teal-400 font-bold uppercase">LED Hardware Spec</span>
              <p className="text-slate-300 font-mono">4x 365nm UV High-Output LED Ring Array</p>
            </div>
            <div className="space-y-1">
              <span className="text-teal-400 font-bold uppercase">Target Skin Diagnostic</span>
              <p className="text-slate-300">Fluorescence activation of C. acnes porphyrins & deep UV melanin sun spots</p>
            </div>
            <div className="space-y-1">
              <span className="text-teal-400 font-bold uppercase">Strobe Timing</span>
              <p className="text-slate-300 font-mono">Trigger Pulse: 100ms @ 12V 1000mA</p>
            </div>
          </div>
        )}

        {activeChannel === 'ir' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-950 p-5 rounded-2xl border border-slate-800 text-xs">
            <div className="space-y-1">
              <span className="text-teal-400 font-bold uppercase">LED Hardware Spec</span>
              <p className="text-slate-300 font-mono">2x 850nm Near-Infrared Matrix Diodes</p>
            </div>
            <div className="space-y-1">
              <span className="text-teal-400 font-bold uppercase">Target Skin Diagnostic</span>
              <p className="text-slate-300">Subcutaneous moisture reflection, collagen elasticity & lipid barrier depth</p>
            </div>
            <div className="space-y-1">
              <span className="text-teal-400 font-bold uppercase">Strobe Timing</span>
              <p className="text-slate-300 font-mono">Trigger Pulse: 180ms @ 12V 600mA</p>
            </div>
          </div>
        )}

      </div>

      {/* Schematic & Microcontroller Wiring Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Wiring & GPIO Pinout */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-teal-400" />
            <span>ESP32-S3 / Raspberry Pi GPIO Pinout</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            The microcontroller executes a 10-second multi-strobe capture sequence synced with the camera shutter:
          </p>

          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-[11px] space-y-2 text-slate-300">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <span className="text-teal-400">GPIO 18 (PWM)</span>
              <span>White LED Ring (Channel 1)</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <span className="text-cyan-400">GPIO 19 (PWM)</span>
              <span>Cross-Polarized LEDs (Channel 2)</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <span className="text-purple-400">GPIO 21 (PWM)</span>
              <span>365nm UV Strobe LEDs (Channel 3)</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <span className="text-emerald-400">CSI / USB-C</span>
              <span>Sony IMX519 Camera Stream (16MP)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-amber-400">GPIO 23</span>
              <span>Capacitive Touch Screen Display</span>
            </div>
          </div>
        </div>

        {/* Bill of Materials (BOM) & Prototype Cost */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-teal-400" />
            <span>Hardware Bill of Materials (BOM)</span>
          </h3>
          
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-slate-300 font-medium">1. Raspberry Pi 5 (8GB RAM) / Jetson Nano</span>
              <span className="text-teal-400 font-bold font-mono">$80.00</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-slate-300 font-medium">2. Sony IMX519 16MP Motorized Autofocus Camera</span>
              <span className="text-teal-400 font-bold font-mono">$28.00</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-slate-300 font-medium">3. 4-Channel Multi-Spectral Strobe Ring & Polarizing Sheets</span>
              <span className="text-teal-400 font-bold font-mono">$35.00</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-slate-300 font-medium">4. 10.1" IPS Capacitive Touchscreen Display</span>
              <span className="text-teal-400 font-bold font-mono">$52.00</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-slate-300 font-medium">5. 3D-Printed Hood Shell & Silicone Chin Rest</span>
              <span className="text-teal-400 font-bold font-mono">$40.00</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-teal-500/15 border border-teal-500/30 text-white font-bold mt-2">
              <span>Total Estimated Prototype Cost:</span>
              <span className="text-teal-300 font-mono text-sm">$235.00</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
