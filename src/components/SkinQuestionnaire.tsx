import React from 'react';
import { Sparkles, Moon, Droplet, Zap, Sun, Apple, Heart, Check } from 'lucide-react';
import { SkinQuestionnaireAnswers } from '../types';

interface SkinQuestionnaireProps {
  answers: SkinQuestionnaireAnswers;
  onChangeAnswers: (updated: SkinQuestionnaireAnswers) => void;
}

export const SkinQuestionnaire: React.FC<SkinQuestionnaireProps> = ({
  answers,
  onChangeAnswers
}) => {
  const updateAnswer = (key: keyof SkinQuestionnaireAnswers, value: string) => {
    onChangeAnswers({
      ...answers,
      [key]: value
    });
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl max-w-xl mx-auto mb-8 text-left space-y-6">
      
      <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
        <div className="w-10 h-10 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-white">6-Question Skin & Lifestyle Intake</h3>
            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30">
              Required for Scan
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">Answer these 6 questions so AI analyzes your exact skin condition & habits.</p>
        </div>
      </div>

      <div className="space-y-5">
        
        {/* Q1: Sleep Hours */}
        <div>
          <label className="block text-xs font-extrabold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-2">
            <Moon className="w-3.5 h-3.5 text-teal-400" />
            <span>1. Average Nightly Sleep Duration?</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { label: '< 6 Hours (Late nights)', val: '< 6 hours late nights' },
              { label: '6 - 7 Hours (Moderate)', val: '6-7 hours' },
              { label: '8+ Hours (Restful)', val: '8+ hours restful' }
            ].map((opt) => (
              <button
                key={opt.val}
                type="button"
                onClick={() => updateAnswer('sleepHours', opt.val)}
                className={`p-2.5 rounded-xl text-xs font-bold transition-all border text-left flex items-center justify-between ${
                  answers.sleepHours === opt.val
                    ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-md shadow-teal-500/20'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                }`}
              >
                <span>{opt.label}</span>
                {answers.sleepHours === opt.val && <Check className="w-3.5 h-3.5 text-slate-950 shrink-0" />}
              </button>
            ))}
          </div>
        </div>

        {/* Q2: Water Intake */}
        <div>
          <label className="block text-xs font-extrabold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-2">
            <Droplet className="w-3.5 h-3.5 text-teal-400" />
            <span>2. Daily Water Intake?</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { label: '< 1.5 Liters (Low)', val: '< 1.5L low water' },
              { label: '1.5 - 2.5 Liters (Adequate)', val: '1.5-2.5L adequate' },
              { label: '3+ Liters (High)', val: '3+L high hydration' }
            ].map((opt) => (
              <button
                key={opt.val}
                type="button"
                onClick={() => updateAnswer('waterIntake', opt.val)}
                className={`p-2.5 rounded-xl text-xs font-bold transition-all border text-left flex items-center justify-between ${
                  answers.waterIntake === opt.val
                    ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-md shadow-teal-500/20'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                }`}
              >
                <span>{opt.label}</span>
                {answers.waterIntake === opt.val && <Check className="w-3.5 h-3.5 text-slate-950 shrink-0" />}
              </button>
            ))}
          </div>
        </div>

        {/* Q3: Stress Level */}
        <div>
          <label className="block text-xs font-extrabold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-teal-400" />
            <span>3. Current Academic / Work Stress Level?</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { label: 'High (Exams / Study Stress)', val: 'High academic study stress' },
              { label: 'Moderate Stress', val: 'Moderate daily stress' },
              { label: 'Low / Relaxed', val: 'Low stress relaxed' }
            ].map((opt) => (
              <button
                key={opt.val}
                type="button"
                onClick={() => updateAnswer('stressLevel', opt.val)}
                className={`p-2.5 rounded-xl text-xs font-bold transition-all border text-left flex items-center justify-between ${
                  answers.stressLevel === opt.val
                    ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-md shadow-teal-500/20'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                }`}
              >
                <span>{opt.label}</span>
                {answers.stressLevel === opt.val && <Check className="w-3.5 h-3.5 text-slate-950 shrink-0" />}
              </button>
            ))}
          </div>
        </div>

        {/* Q4: Sun Exposure & SPF */}
        <div>
          <label className="block text-xs font-extrabold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-2">
            <Sun className="w-3.5 h-3.5 text-teal-400" />
            <span>4. Sun Exposure & Sunscreen (SPF) Routine?</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { label: 'Rarely Use Sunscreen', val: 'Rarely use sunscreen' },
              { label: 'Daily Sunscreen (SPF 30+)', val: 'Daily SPF 30+ sunscreen' },
              { label: 'Mostly Indoors', val: 'Mostly indoors limited sun' }
            ].map((opt) => (
              <button
                key={opt.val}
                type="button"
                onClick={() => updateAnswer('spfUsage', opt.val)}
                className={`p-2.5 rounded-xl text-xs font-bold transition-all border text-left flex items-center justify-between ${
                  answers.spfUsage === opt.val
                    ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-md shadow-teal-500/20'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                }`}
              >
                <span>{opt.label}</span>
                {answers.spfUsage === opt.val && <Check className="w-3.5 h-3.5 text-slate-950 shrink-0" />}
              </button>
            ))}
          </div>
        </div>

        {/* Q5: Diet & Fruit Habits */}
        <div>
          <label className="block text-xs font-extrabold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-2">
            <Apple className="w-3.5 h-3.5 text-teal-400" />
            <span>5. Diet & Fast Food / Fruit Habits?</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { label: 'Frequent Sugar / Fast Food', val: 'Frequent fast food sugar' },
              { label: 'Balanced Home Meals', val: 'Balanced home cooked meals' },
              { label: 'High Fruit & Green Diet', val: 'High fruit and antioxidant diet' }
            ].map((opt) => (
              <button
                key={opt.val}
                type="button"
                onClick={() => updateAnswer('dietHabit', opt.val)}
                className={`p-2.5 rounded-xl text-xs font-bold transition-all border text-left flex items-center justify-between ${
                  answers.dietHabit === opt.val
                    ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-md shadow-teal-500/20'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                }`}
              >
                <span>{opt.label}</span>
                {answers.dietHabit === opt.val && <Check className="w-3.5 h-3.5 text-slate-950 shrink-0" />}
              </button>
            ))}
          </div>
        </div>

        {/* Q6: Sensitivity & Breakout Propensity */}
        <div>
          <label className="block text-xs font-extrabold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-2">
            <Heart className="w-3.5 h-3.5 text-teal-400" />
            <span>6. Skin Sensitivity & Pimple Flare-Ups?</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { label: 'Breakouts Easily / Pimples', val: 'Breakouts easily pimple prone' },
              { label: 'Mild Redness / T-Zone Sheen', val: 'Mild redness T-zone sheen' },
              { label: 'Rarely Breaks Out', val: 'Rarely breaks out' }
            ].map((opt) => (
              <button
                key={opt.val}
                type="button"
                onClick={() => updateAnswer('sensitivity', opt.val)}
                className={`p-2.5 rounded-xl text-xs font-bold transition-all border text-left flex items-center justify-between ${
                  answers.sensitivity === opt.val
                    ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-md shadow-teal-500/20'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                }`}
              >
                <span>{opt.label}</span>
                {answers.sensitivity === opt.val && <Check className="w-3.5 h-3.5 text-slate-950 shrink-0" />}
              </button>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
