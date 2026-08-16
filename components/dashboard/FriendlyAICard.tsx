import {
  Sparkles,
  Target,
  TrendingUp,
  Wand2,
} from 'lucide-react';

export function FriendlyAICard() {
  const capabilities = [
    {
      icon: Target,
      title: '🎯 Find better job matches',
      description:
        'See opportunities that match what you can actually do.',
    },
    {
      icon: Wand2,
      title: '✨ Improve your CV',
      description:
        'PlugMe can help tailor your CV for the job you are applying for.',
    },
    {
      icon: TrendingUp,
      title: '📈 Understand your strengths',
      description:
        'See what makes your profile stand out to recruiters.',
    },
  ];

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-orange-100 p-2.5 text-orange-600">
          <Sparkles className="h-5 w-5" />
        </div>

        <div>
          <h3 className="text-base font-bold text-slate-900">
            Meet your PlugMe AI career assistant ✨
          </h3>

          <p className="text-xs text-slate-500">
            PlugMe looks at your experience, skills and education to help you
            find jobs that fit you better.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {capabilities.map((capability) => {
          const Icon = capability.icon;

          return (
            <div
              key={capability.title}
              className="relative space-y-1.5 rounded-xl border border-slate-100 bg-slate-50 p-4"
            >
              <div className="mb-1 flex items-center justify-between">
                <Icon className="h-4 w-4 text-orange-500" />

                <span className="rounded-full bg-slate-200/60 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                  Coming soon
                </span>
              </div>

              <h4 className="text-xs font-bold text-slate-900">
                {capability.title}
              </h4>

              <p className="text-[11px] leading-relaxed text-slate-500">
                {capability.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}