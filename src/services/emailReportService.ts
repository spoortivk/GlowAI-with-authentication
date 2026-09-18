import { SkinAnalysisResult, SendSkinReportResponse } from '../types';

/**
 * Validates whether the given string is a valid email format.
 */
export function isValidEmail(email?: string | null): boolean {
  if (!email || typeof email !== 'string') return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

/**
 * Masks an email for privacy display, e.g. "alex.morgan@example.com" -> "al***@example.com"
 */
export function maskEmail(email?: string | null): string {
  if (!email) return '';
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 1) return trimmed;
  
  const userPart = trimmed.slice(0, atIndex);
  const domainPart = trimmed.slice(atIndex);
  
  const visibleChars = Math.min(2, userPart.length);
  return `${userPart.slice(0, visibleChars)}***${domainPart}`;
}

/**
 * Sends skin analysis report to user's email via backend service.
 * Strips raw capturedFrame to preserve bandwidth and privacy.
 */
export async function sendSkinReportEmail(
  email: string,
  report: SkinAnalysisResult,
  userName?: string
): Promise<SendSkinReportResponse> {
  const trimmedEmail = email?.trim();
  if (!isValidEmail(trimmedEmail)) {
    return {
      success: false,
      message: 'Invalid email address provided.'
    };
  }

  // Strip capturedFrame base64 string before sending
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { capturedFrame, ...sanitizedReport } = report;

  try {
    const response = await fetch('/api/send-skin-report', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: trimmedEmail,
        report: sanitizedReport,
        userName: userName?.trim() || 'Valued GlowAI User'
      })
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMsg = data?.message || `Server returned error (${response.status})`;
      return {
        success: false,
        message: errorMsg
      };
    }

    return {
      success: data?.success ?? true,
      message: data?.message || 'Report sent successfully to your email.',
      isConfigured: data?.isConfigured,
      previewUrl: data?.previewUrl
    };
  } catch (error) {
    console.warn('[emailReportService] Network or server error sending report:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Failed to reach email service.'
    };
  }
}

/**
 * Checks if the backend has live SMTP credentials configured in .env
 */
export async function checkEmailServerStatus(): Promise<{ isConfigured: boolean; smtpHost?: string; smtpUser?: string }> {
  try {
    const res = await fetch('/api/email-status');
    if (!res.ok) return { isConfigured: false };
    const data = await res.json();
    return {
      isConfigured: !!data?.isConfigured,
      smtpHost: data?.smtpHost,
      smtpUser: data?.smtpUser
    };
  } catch {
    return { isConfigured: false };
  }
}

/**
 * Live configure Gmail SMTP credentials and test connection with Google servers
 */
export async function configureGmailSmtp(email: string, appPassword: string): Promise<{ success: boolean; message: string }> {
  try {
    const res = await fetch('/api/configure-smtp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, appPassword })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) {
      return {
        success: false,
        message: data?.message || 'Failed to connect to Gmail.'
      };
    }
    return {
      success: true,
      message: data.message
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Network error connecting to Gmail.'
    };
  }
}
