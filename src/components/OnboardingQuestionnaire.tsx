import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Droplets,
  Target,
  Sun,
  AlertCircle,
  ShieldCheck
} from 'lucide-react';
import { OnboardingQuestionnaireAnswers } from '../types';

interface OnboardingQuestionnaireProps {
  userName: string;
  initialAnswers?: OnboardingQuestionnaireAnswers;
  onComplete: (answers: OnboardingQuestionnaireAnswers) => Promise<void>;
}

const QUESTIONS: Array<{
  key: keyof Omit<OnboardingQuestionnaireAnswers, 'completedAt'>;
  number: number;
  title: string;
  subtitle: string;
  options: string[];
}> = [
  {
    key: 'skinType',
    number: 1,
    title: 'What is your skin type?',
    subtitle: 'Select the option that best describes how your skin usually feels.',
    options: ['Oily', 'Dry', 'Normal', 'Combination', 'Sensitive', 'Not Sure']
  },
  {
    key: 'mainConcern',
    number: 2,
    title: 'What is your main skin concern?',
    subtitle: 'GlowAI uses this to prioritize recommendations in your routine and GlowBot.',
    options: ['Acne', 'Pimples', 'Dark Spots', 'Pigmentation', 'Dullness', 'None']
  },
  {
    key: 'drynessFrequency',
    number: 3,
    title: 'How often does your skin feel dry?',
    subtitle: 'Helps calibrate epidermal moisture barrier and hydration guidance.',
    options: ['Never', 'Sometimes', 'Often', 'Always']
  },
  {
    key: 'waterIntake',
    number: 4,
    title: 'How much water do you drink daily?',
    subtitle: 'Daily cellular hydration directly influences barrier elasticity and dullness.',
    options: ['Less than 1 litre', '1–2 litres', '2–3 litres', 'More than 3 litres']
  },
  {
    key: 'skincareGoal',
    number: 5,
    title: 'What is your primary skincare goal?',
    subtitle: 'Choose the outcome you want to focus on first.',
    options: ['Clear Skin', 'Hydration', 'Glow', 'Acne Control', 'Even Skin Tone']
  }
];

export const OnboardingQuestionnaire: React.FC<OnboardingQuestionnaireProps> = ({
  userName,
  initialAnswers,
  onComplete
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Partial<OnboardingQuestionnaireAnswers>>(() => ({
    ...(initialAnswers || {})
  }));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentQuestion = QUESTIONS[stepIndex];
  const selectedValue = answers[currentQuestion.key] as string | undefined;
  const progressPercent = Math.round(((stepIndex + 1) / QUESTIONS.length) * 100);

  const handleSelectOption = (option: string) => {
    setErrorMsg(null);
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.key]: option
    }));
  };

  const handleNext = () => {
    if (!selectedValue) {
      setErrorMsg('Please select an option before continuing.');
      return;
    }
    setErrorMsg(null);
    if (stepIndex < QUESTIONS.length - 1) {
      setStepIndex((prev) => prev + 1);
    }
  };

  const handlePrevious = () => {
    setErrorMsg(null);
    if (stepIndex > 0) {
      setStepIndex((prev) => prev - 1);
    }
  };

  const handleSubmit = async () => {
    for (const q of QUESTIONS) {
      if (!answers[q.key]) {
        setErrorMsg(`Please answer Question ${q.number}: "${q.title}"`);
        setStepIndex(q.number - 1);
        return;
      }
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await onComplete({
        skinType: answers.skinType as OnboardingQuestionnaireAnswers['skinType'],
        mainConcern: answers.mainConcern as OnboardingQuestionnaireAnswers['mainConcern'],
        drynessFrequency: answers.drynessFrequency as OnboardingQuestionnaireAnswers['drynessFrequency'],
        waterIntake: answers.waterIntake as OnboardingQuestionnaireAnswers['waterIntake'],
        skincareGoal: answers.skincareGoal as OnboardingQuestionnaireAnswers['skincareGoal'],
        completedAt: new Date().toISOString()
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to save your answers right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] bg-cyber-glow bg-tech-grid text-slate-100 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div className="fixed -top-32 left-1/4 w-[36rem] h-[36rem] bg-gradient-to-br from-teal-500/20 via-emerald-500/10 to-transparent rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="fixed -bottom-32 right-1/4 w-[34rem] h-[34rem] bg-gradient-to-bl from-cyan-500/15 via-blue-500/10 to-transparent rounded-full blur-[130px] pointer-events-none -z-10" />

      <div className="w-full max-w-2xl rounded-3xl glass-card-luxury border border-white/10 shadow-[0_30px_90px_rgba(0,0,0,0.9)] p-6 sm:p-10 space-y-7 relative z-10 backdrop-blur-2xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-teal-400 via-emerald-400 to-cyan-400 flex items-center justify-center text-slate-950 shadow-lg shadow-teal-500/25 shrink-0">
              <Sparkles className="w-5 h-5 fill-slate-950" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-teal-400 block">
                Welcome, {userName} • Step {stepIndex + 1} of {QUESTIONS.length}
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-white font-display">
                Personalize Your Skin Profile
              </h1>
            </div>
          </div>

          <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 self-start sm:self-center">
            {progressPercent}% Complete
          </span>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <motion.div
              className="h-full bg-gradient-to-r from-teal-400 via-cyan-400 to-emerald-400 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-500">
            {QUESTIONS.map((q, idx) => (
              <button
                key={q.key}
                type="button"
                onClick={() => {
                  if (idx <= stepIndex || answers[q.key]) {
                    setErrorMsg(null);
                    setStepIndex(idx);
                  }
                }}
                className={`px-2 py-0.5 rounded-md transition-colors ${
                  idx === stepIndex
                    ? 'text-teal-300 font-bold'
                    : answers[q.key]
                    ? 'text-emerald-400 cursor-pointer hover:text-emerald-300'
                    : 'text-slate-600'
                }`}
              >
                Q{q.number}
              </button>
            ))}
          </div>
        </div>

        {/* Question Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion.key}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                {stepIndex === 0 && <Sparkles className="w-3.5 h-3.5" />}
                {stepIndex === 1 && <Target className="w-3.5 h-3.5" />}
                {stepIndex === 2 && <Sun className="w-3.5 h-3.5" />}
                {stepIndex === 3 && <Droplets className="w-3.5 h-3.5" />}
                {stepIndex === 4 && <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>Question {currentQuestion.number}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                {currentQuestion.title}
              </h2>
              <p className="text-xs text-slate-400">{currentQuestion.subtitle}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQuestion.options.map((option) => {
                const isSelected = selectedValue === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => handleSelectOption(option)}
                    className={`p-4 rounded-2xl border text-left text-sm font-bold transition-all flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-teal-400 to-emerald-400 text-slate-950 border-teal-300 shadow-lg shadow-teal-500/20 scale-[1.01]'
                        : 'bg-slate-900/90 hover:bg-slate-800/90 text-slate-200 border-slate-800 hover:border-teal-500/40'
                    }`}
                  >
                    <span>{option}</span>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-slate-950 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Validation Error */}
        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-800/80">
          <button
            type="button"
            onClick={handlePrevious}
            disabled={stepIndex === 0 || isSubmitting}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          {stepIndex < QUESTIONS.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg shadow-teal-500/20 transition-all hover:scale-[1.02] cursor-pointer"
            >
              <span>Next Question</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-teal-400 via-cyan-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg shadow-teal-500/25 transition-all hover:scale-[1.02] disabled:opacity-50 cursor-pointer"
            >
              <span>{isSubmitting ? 'Saving Profile...' : 'Complete & Enter GlowAI'}</span>
              <CheckCircle2 className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
          <span>Answers are saved securely to your Firebase profile and can be edited anytime.</span>
        </div>
      </div>
    </div>
  );
};
