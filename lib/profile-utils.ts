import type { CandidateProfile, MasterCV } from '@/types/dashboard';

export interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
}

export interface CandidateGuidance {
  headline: string;
  subtext: string;
  actionText: string;
  actionHref: string;
}

export function calculateProfileCompletion(
  profile: CandidateProfile | null,
  masterCV: MasterCV | null
): number {
  if (!profile && !masterCV) {
    return 0;
  }

  let completed = 0;
  const totalSections = 7;

  // Master CV uploaded
  if (masterCV) {
    completed++;
  }

  // Professional summary
  if (profile?.summary?.trim()) {
    completed++;
  }

  // Skills
  if (profile?.skills && profile.skills.length > 0) {
    completed++;
  }

  // Experience
  if (profile?.experience && profile.experience.length > 0) {
    completed++;
  }

  // Education
  if (profile?.education && profile.education.length > 0) {
    completed++;
  }

  // Certifications
  if (profile?.certifications && profile.certifications.length > 0) {
    completed++;
  }

  // CV has been processed by AI
  if (masterCV?.is_parsed) {
    completed++;
  }

  return Math.round((completed / totalSections) * 100);
}

export function buildProfileChecklist(
  profile: CandidateProfile | null,
  masterCV: MasterCV | null
): ChecklistItem[] {
  return [
    {
      id: 'cv',
      label: 'CV uploaded',
      completed: !!masterCV,
    },
    {
      id: 'summary',
      label: 'Professional summary added',
      completed: !!profile?.summary?.trim(),
    },
    {
      id: 'skills',
      label: 'Skills added',
      completed: !!profile?.skills?.length,
    },
    {
      id: 'experience',
      label: 'Experience added',
      completed: !!profile?.experience?.length,
    },
    {
      id: 'education',
      label: 'Education added',
      completed: !!profile?.education?.length,
    },
    {
      id: 'certifications',
      label: 'Certifications added',
      completed: !!profile?.certifications?.length,
    },
    {
      id: 'ai',
      label: 'CV understood by PlugMe AI',
      completed: !!masterCV?.is_parsed,
    },
  ];
}

export function getCandidateGuidance(
  profile: CandidateProfile | null,
  masterCV: MasterCV | null
): CandidateGuidance {
  // No CV yet
  if (!masterCV) {
    return {
      headline: 'Upload your CV to get started',
      subtext:
        'Your CV is the first step. PlugMe will use it to understand your experience and help you discover better opportunities.',
      actionText: 'Upload My CV',
      actionHref: '/dashboard/cv',
    };
  }

  // CV exists but AI has not processed it
  if (!masterCV.is_parsed) {
    return {
      headline: 'Your CV is uploaded',
      subtext:
        'Your CV is safely stored. Once PlugMe finishes preparing your profile, you can continue building your career profile.',
      actionText: 'Check My Profile',
      actionHref: '/dashboard/profile',
    };
  }

  // CV is parsed but profile is incomplete
  const hasSummary = !!profile?.summary?.trim();
  const hasSkills = !!profile?.skills?.length;
  const hasExperience = !!profile?.experience?.length;
  const hasEducation = !!profile?.education?.length;

  if (!hasSummary || !hasSkills || !hasExperience || !hasEducation) {
    return {
      headline: 'Complete your profile',
      subtext:
        'PlugMe understands your CV. Add any missing information so we can build a stronger picture of your experience.',
      actionText: 'Complete My Profile',
      actionHref: '/dashboard/profile',
    };
  }

  // Profile is ready
  return {
    headline: 'Your profile is ready',
    subtext:
      'PlugMe has the information it needs to help you discover opportunities that fit your experience.',
    actionText: 'Find Jobs',
    actionHref: '/dashboard/jobs',
  };
}