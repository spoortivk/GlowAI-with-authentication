import React, { useState } from 'react';
import { User, X, Check, ShieldCheck, Briefcase, Target, Sparkles, Calendar, Mail, UserPlus } from 'lucide-react';
import { UserProfile, SkinType } from '../types';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: UserProfile;
  onSaveProfile: (profile: UserProfile) => Promise<void>;
  onSwitchUser?: (newUser: UserProfile) => Promise<void>;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  currentProfile,
  onSaveProfile,
  onSwitchUser
}) => {
  // Key Information Fields
  const [name, setName] = useState(currentProfile.name || 'Alex Morgan');
  const [email, setEmail] = useState(() => {
    if (currentProfile.email) return currentProfile.email;
    try {
      return localStorage.getItem('glowai_user_email') || '';
    } catch {
      return '';
    }
  });
  const [age, setAge] = useState<number | undefined>(currentProfile.age || 20);
  const [occupation, setOccupation] = useState(currentProfile.occupation || 'Student');
  const [primaryConcern, setPrimaryConcern] = useState(currentProfile.primaryConcern || 'Acne & Pimple Control');
  const [skinType, setSkinType] = useState<SkinType>(currentProfile.skinType || 'Combination');
  const [apiKey, setApiKey] = useState(() => {
    try {
      return localStorage.getItem('glowai_gemini_api_key') || '';
    } catch {
      return '';
    }
  });

  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSaving(true);
    try {
      if (apiKey.trim()) {
        localStorage.setItem('glowai_gemini_api_key', apiKey.trim());
      } else {
        localStorage.removeItem('glowai_gemini_api_key');
      }

      const trimmedEmail = email.trim();
      if (trimmedEmail) {
        localStorage.setItem('glowai_user_email', trimmedEmail);
      }

      const updatedProfile: UserProfile = {
        ...currentProfile,
        name: name.trim(),
        email: trimmedEmail || undefined,
        age: age ? Number(age) : 20,
        occupation: occupation.trim() || 'Student',
        primaryConcern: primaryConcern || 'Acne & Pimple Control',
        skinType: skinType || 'Combination',
        updatedAt: new Date().toISOString()
      };
      await onSaveProfile(updatedProfile);
      onClose();
    } catch (err) {
      console.error('Error updating user profile:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateNewUser = async () => {
    setIsSaving(true);
    try {
      const newId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const newProfile: UserProfile = {
        userId: newId,
        name: name.trim() && name !== currentProfile.name ? name.trim() : 'New User',
        email: email.trim() || undefined,
        age: age ? Number(age) : 22,
        occupation: occupation.trim() || 'Individual',
        primaryConcern: primaryConcern || 'Skin Health & Radiance',
        skinType: skinType || 'Normal',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      if (onSwitchUser) {
        await onSwitchUser(newProfile);
      } else {
        await onSaveProfile(newProfile);
      }
      onClose();
    } catch (err) {
      console.error('Error switching user profile:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/85 backdrop-blur-2xl p-4 overflow-y-auto">
      <div className="glass-card-luxury text-slate-100 rounded-3xl w-full max-w-lg p-6 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.9)] relative my-8 border border-white/10 animate-in fade-in zoom-in-95 duration-200">
        
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-800">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-bold text-white">Glow User Account Setup</h3>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30">
                5 Details Required
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Configure your 5 key details for customized facial analysis & zone reports</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* FIELD 1: Full Name */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-teal-400" />
              <span>1. Your Full Name</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Spoorti"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-sm font-medium"
            />
          </div>

          {/* FIELD: Email Address */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-teal-400" />
                <span>Email Address (For Reports)</span>
              </span>
              <span className="text-[10px] text-teal-400/80 font-medium">Auto-Delivery</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. alex@example.com"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-sm font-medium"
            />
            <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
              <span>We'll use this email to automatically send your GlowAI skin analysis reports.</span>
            </p>
          </div>

          {/* FIELD 2: Age */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-teal-400" />
              <span>2. Age</span>
            </label>
            <input
              type="number"
              min="10"
              max="120"
              required
              value={age || ''}
              onChange={(e) => setAge(e.target.value ? parseInt(e.target.value, 10) : undefined)}
              placeholder="e.g. 20"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-sm font-medium"
            />
          </div>

          {/* FIELD 3: Occupation / Role */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-teal-400" />
              <span>3. Occupation / Role</span>
            </label>
            <select
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 focus:outline-none focus:border-teal-500 text-sm font-medium"
            >
              <option value="Student">Student (High Screen Time / Exam Stress)</option>
              <option value="Software Engineer / Desk Professional">Software Engineer / Desk Professional</option>
              <option value="Medical / Healthcare Professional">Medical / Healthcare Professional</option>
              <option value="Outdoor Professional / Field Work">Outdoor Professional / Field Work</option>
              <option value="Homemaker & Caregiver">Homemaker & Caregiver</option>
              <option value="Creative / Fitness Trainer">Creative / Fitness Trainer</option>
            </select>
          </div>

          {/* FIELD 4: Primary Skin Concern */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-teal-400" />
              <span>4. Primary Skin Concern</span>
            </label>
            <select
              value={primaryConcern}
              onChange={(e) => setPrimaryConcern(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 focus:outline-none focus:border-teal-500 text-sm font-medium"
            >
              <option value="Acne & Pimple Control">Acne & Active Pimple Control</option>
              <option value="Dark Spots & Pigmentation">Dark Spots & Post-Acne Pigmentation</option>
              <option value="Dullness & Skin Radiance">Dullness & Skin Radiance Boost</option>
              <option value="Enlarged Pores & Excessive Sebum">Enlarged Pores & T-Zone Oiliness</option>
              <option value="Dryness & Lip Chapping">Dryness & Natural Pink Lip Glow</option>
              <option value="Sensitivity & Redness">Skin Sensitivity & Redness</option>
            </select>
          </div>

          {/* FIELD 5: Self-Reported Skin Type */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-400" />
              <span>5. Baseline Skin Type Calibration</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Combination', 'Normal', 'Oily', 'Dry', 'Sensitive'] as SkinType[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSkinType(st)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                    skinType === st
                      ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-md shadow-teal-500/20'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* FIELD 6: Gemini API Key (Optional) */}
          <div className="pt-2 border-t border-slate-800">
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>Google Gemini API Key (Optional)</span>
              </span>
              {apiKey.trim() ? (
                <span className="text-[10px] text-emerald-400 font-mono font-bold">Cloud Key Active</span>
              ) : (
                <span className="text-[10px] text-slate-500 font-mono">Local CV Engine Active</span>
              )}
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy... (Paste to enable Gemini 3.8/2.5 cloud vision)"
              className="w-full px-4 py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-xs font-mono"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Leave blank to use the on-device Computer Vision pixel engine. Get a free key at{' '}
              <a href="https://aistudio.google.com" target="_blank" rel="noreferrer" className="text-teal-400 hover:underline">
                aistudio.google.com
              </a>.
            </p>
          </div>

          <div className="p-3 bg-slate-800/60 rounded-2xl border border-slate-800 flex items-start gap-2.5 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
            <p>Profile information dynamically customizes your clinical skin report and zone findings.</p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={handleCreateNewUser}
              disabled={isSaving}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/30 text-xs font-bold transition-all active:scale-95"
              title="Create a new isolated user session (User A, User B, User C)"
            >
              <UserPlus className="w-4 h-4 text-teal-400" />
              <span>+ New User Session</span>
            </button>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-colors"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSaving || !name.trim()}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold shadow-lg shadow-teal-500/20 transition-all disabled:opacity-50"
              >
                {isSaving ? (
                  <span>Saving...</span>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Save Details</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>
  );
};

