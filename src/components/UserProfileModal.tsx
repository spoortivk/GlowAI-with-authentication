import React, { useState, useEffect } from 'react';
import {
  User,
  X,
  Check,
  ShieldCheck,
  Briefcase,
  Target,
  Sparkles,
  Calendar,
  Mail,
  KeyRound,
  Trash2,
  ClipboardList,
  History,
  AlertTriangle
} from 'lucide-react';
import { UserProfile, SkinType, OnboardingQuestionnaireAnswers } from '../types';
import { changeUserPassword, deleteUserAccountAndData } from '../lib/firebase';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: UserProfile;
  userEmail?: string;
  onSaveProfile: (profile: UserProfile) => Promise<void>;
  onOpenHistory?: () => void;
  onClearScanImages?: () => Promise<void>;
  onAccountDeleted?: () => void;
}

const DEFAULT_QUESTIONNAIRE: OnboardingQuestionnaireAnswers = {
  skinType: 'Normal',
  mainConcern: 'None',
  drynessFrequency: 'Sometimes',
  waterIntake: '1–2 litres',
  skincareGoal: 'Glow'
};

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  currentProfile,
  userEmail,
  onSaveProfile,
  onOpenHistory,
  onClearScanImages,
  onAccountDeleted
}) => {
  const [activeSection, setActiveSection] = useState<'profile' | 'questionnaire' | 'security'>('profile');

  // Key Information Fields
  const [name, setName] = useState(currentProfile.name || 'Glow User');
  const [email, setEmail] = useState(userEmail || currentProfile.email || '');
  const [age, setAge] = useState<number | undefined>(currentProfile.age || 22);
  const [occupation, setOccupation] = useState(currentProfile.occupation || 'Student');
  const [primaryConcern, setPrimaryConcern] = useState(currentProfile.primaryConcern || 'Acne & Pimple Control');
  const [skinType, setSkinType] = useState<SkinType>(currentProfile.skinType || 'Normal');

  // 5-Question Onboarding Answers
  const [questionnaire, setQuestionnaire] = useState<OnboardingQuestionnaireAnswers>(
    currentProfile.onboardingQuestionnaire || DEFAULT_QUESTIONNAIRE
  );

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Privacy & Account Deletion State
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [privacyStatus, setPrivacyStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isProcessingDataAction, setIsProcessingDataAction] = useState(false);

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName(currentProfile.name || 'Glow User');
      setEmail(userEmail || currentProfile.email || '');
      setAge(currentProfile.age || 22);
      setOccupation(currentProfile.occupation || 'Student');
      setPrimaryConcern(currentProfile.primaryConcern || 'Skin Health & Radiance');
      setSkinType(currentProfile.skinType || 'Normal');
      setQuestionnaire(currentProfile.onboardingQuestionnaire || DEFAULT_QUESTIONNAIRE);
      setPasswordStatus(null);
      setPrivacyStatus(null);
    }
  }, [isOpen, currentProfile, userEmail]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSaving(true);
    try {
      const trimmedEmail = email.trim();
      if (trimmedEmail) {
        try {
          localStorage.setItem('glowai_user_email', trimmedEmail);
        } catch {}
      }

      const resolvedSkinType: SkinType =
        questionnaire.skinType !== 'Not Sure'
          ? questionnaire.skinType
          : (skinType || 'Normal');

      const updatedProfile: UserProfile = {
        ...currentProfile,
        name: name.trim(),
        email: trimmedEmail || currentProfile.email || undefined,
        age: age ? Number(age) : 22,
        occupation: occupation.trim() || 'Individual',
        primaryConcern: primaryConcern || 'Skin Health & Radiance',
        skinType: activeSection === 'questionnaire' ? resolvedSkinType : (skinType || 'Normal'),
        onboardingQuestionnaire: questionnaire,
        onboardingCompleted: true,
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

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);
    if (!currentPassword) {
      setPasswordStatus({ type: 'error', text: 'Please enter your current password.' });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordStatus({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordStatus({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await changeUserPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordStatus({ type: 'success', text: 'Password updated successfully.' });
    } catch (err: any) {
      setPasswordStatus({
        type: 'error',
        text: err?.message || 'Could not update password. Please verify your current password.'
      });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleClearImagesClick = async () => {
    if (!onClearScanImages) return;
    setPrivacyStatus(null);
    setIsProcessingDataAction(true);
    try {
      await onClearScanImages();
      setPrivacyStatus({ type: 'success', text: 'All stored facial images cleared while keeping metric history.' });
    } catch (err: any) {
      setPrivacyStatus({ type: 'error', text: err?.message || 'Failed to clear stored images.' });
    } finally {
      setIsProcessingDataAction(false);
    }
  };

  const handleDeleteAccountClick = async () => {
    setPrivacyStatus(null);
    if (!deletePassword) {
      setPrivacyStatus({ type: 'error', text: 'Enter your current password to confirm account deletion.' });
      return;
    }
    setIsProcessingDataAction(true);
    try {
      await deleteUserAccountAndData(deletePassword);
      setShowDeleteConfirm(false);
      setDeletePassword('');
      onAccountDeleted?.();
    } catch (err: any) {
      setPrivacyStatus({
        type: 'error',
        text: err?.message || 'Account deletion failed. Please verify your password.'
      });
    } finally {
      setIsProcessingDataAction(false);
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

        <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-800">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xl font-bold text-white">Profile & Privacy Settings</h3>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30">
                Account Hub
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Manage your personal profile, 5-question skin survey, password, and data privacy
            </p>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-900/90 border border-slate-800 rounded-2xl mb-5">
          <button
            type="button"
            onClick={() => setActiveSection('profile')}
            className={`py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeSection === 'profile'
                ? 'bg-teal-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Profile</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('questionnaire')}
            className={`py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeSection === 'questionnaire'
                ? 'bg-teal-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Skin Quiz</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('security')}
            className={`py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeSection === 'security'
                ? 'bg-teal-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Security</span>
          </button>
        </div>

        {activeSection !== 'security' ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          {activeSection === 'profile' ? (
            <>
          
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

          {/* FIELD 6: History shortcut */}
          {onOpenHistory && (
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-3">
              <div className="text-xs text-slate-400">
                Review past facial reports & score progress
              </div>
              <button
                type="button"
                onClick={onOpenHistory}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/30 text-xs font-bold inline-flex items-center gap-1.5 transition-all"
              >
                <History className="w-3.5 h-3.5" />
                <span>View Scan History</span>
              </button>
            </div>
          )}
            </>
          ) : (
            <div className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1.5 uppercase">
                  1. What is your skin type?
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Oily', 'Dry', 'Normal', 'Combination', 'Sensitive', 'Not Sure'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setQuestionnaire((q) => ({ ...q, skinType: opt }))}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all ${
                        questionnaire.skinType === opt
                          ? 'bg-teal-500 text-slate-950 border-teal-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1.5 uppercase">
                  2. What is your main skin concern?
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Acne', 'Pimples', 'Dark Spots', 'Pigmentation', 'Dullness', 'None'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setQuestionnaire((q) => ({ ...q, mainConcern: opt }))}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all ${
                        questionnaire.mainConcern === opt
                          ? 'bg-teal-500 text-slate-950 border-teal-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1.5 uppercase">
                  3. How often does your skin feel dry?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(['Never', 'Sometimes', 'Often', 'Always'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setQuestionnaire((q) => ({ ...q, drynessFrequency: opt }))}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all ${
                        questionnaire.drynessFrequency === opt
                          ? 'bg-teal-500 text-slate-950 border-teal-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1.5 uppercase">
                  4. How much water do you drink daily?
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['Less than 1 litre', '1–2 litres', '2–3 litres', 'More than 3 litres'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setQuestionnaire((q) => ({ ...q, waterIntake: opt }))}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all ${
                        questionnaire.waterIntake === opt
                          ? 'bg-teal-500 text-slate-950 border-teal-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1.5 uppercase">
                  5. What is your primary skincare goal?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {(['Clear Skin', 'Hydration', 'Glow', 'Acne Control', 'Even Skin Tone'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setQuestionnaire((q) => ({ ...q, skincareGoal: opt }))}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all ${
                        questionnaire.skincareGoal === opt
                          ? 'bg-teal-500 text-slate-950 border-teal-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="p-3 bg-slate-800/60 rounded-2xl border border-slate-800 flex items-start gap-2.5 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
            <p>Profile and questionnaire details personalize your scan insights and GlowBot advice. AI credentials are protected server-side.</p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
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
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
        ) : (
          <div className="space-y-5">
            {/* Change Password Form */}
            <form onSubmit={handleChangePasswordSubmit} className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-300">
                <KeyRound className="w-4 h-4" />
                <span>Change Password</span>
              </div>

              {passwordStatus && (
                <div className={`p-2.5 rounded-xl text-xs font-medium border ${
                  passwordStatus.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}>
                  {passwordStatus.text}
                </div>
              )}

              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 6 chars)"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
                />
                <input
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
                />
              </div>
              <button
                type="submit"
                disabled={isUpdatingPassword}
                className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-all disabled:opacity-50"
              >
                {isUpdatingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>

            {/* Privacy & Retention Controls */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200">
                <ShieldCheck className="w-4 h-4 text-teal-400" />
                <span>Image Retention & Account Deletion</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Your scan history is isolated to your Firebase UID. Facial images require explicit consent and are used strictly for aesthetic skin tracking, not medical diagnosis.
              </p>

              {privacyStatus && (
                <div className={`p-2.5 rounded-xl text-xs font-medium border ${
                  privacyStatus.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}>
                  {privacyStatus.text}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {onClearScanImages && (
                  <button
                    type="button"
                    disabled={isProcessingDataAction}
                    onClick={handleClearImagesClick}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-amber-400" />
                    <span>Clear Saved Scan Images</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm((prev) => !prev)}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-bold text-rose-300 inline-flex items-center gap-1.5 transition-all"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Delete Account & Data</span>
                </button>
              </div>

              {showDeleteConfirm && (
                <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/30 space-y-2.5">
                  <p className="text-[11px] text-rose-200">
                    This permanently deletes your account, profile, scan reports, and cart data. Enter your password to confirm:
                  </p>
                  <input
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Confirm account password"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-rose-500/40 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-rose-400"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isProcessingDataAction}
                      onClick={handleDeleteAccountClick}
                      className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-black text-xs transition-all disabled:opacity-50"
                    >
                      {isProcessingDataAction ? 'Deleting...' : 'Permanently Delete Account'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowDeleteConfirm(false);
                        setDeletePassword('');
                      }}
                      className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

