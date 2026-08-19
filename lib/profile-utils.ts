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

  if (masterCV) {
    completed++;
  }

  if (profile?.summary?.trim()) {
    completed++;
  }

  if (profile?.skills && profile.skills.length > 0) {
    completed++;
  }

  if (profile?.experience && profile.experience.length > 0) {
    completed++;
  }

  if (profile?.education && profile.education.length > 0) {
    completed++;
  }

  if (profile?.certifications && profile.certifications.length > 0) {
    completed++;
  }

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
  if (!masterCV) {
    return {
      headline: 'Upload your CV to get started',
      subtext:
        'Your CV is the first step. PlugMe will use it to understand your experience and help you discover better opportunities.',
      actionText: 'Upload My CV',
      actionHref: '/cv',
    };
  }

  if (!masterCV.is_parsed) {
    return {
      headline: 'Your CV is uploaded',
      subtext:
        'Your CV is safely stored. Once PlugMe finishes preparing your profile, you can continue building your career profile.',
      actionText: 'Check My Profile',
      actionHref: '/profile',
    };
  }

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
      actionHref: '/profile',
    };
  }

  return {
    headline: 'Your profile is ready',
    subtext:
      'PlugMe has the information it needs to help you discover opportunities that fit your experience.',
    actionText: 'Find Jobs',
    actionHref: '/',
  };
}
