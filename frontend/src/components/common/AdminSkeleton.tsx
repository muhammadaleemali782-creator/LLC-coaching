import React from 'react';

interface AdminSkeletonProps {
  variant?: 'cards' | 'table' | 'kpi';
  count?: number;
}

export const AdminSkeleton: React.FC<AdminSkeletonProps> = ({ variant = 'cards', count = 4 }) => {
  const items = Array.from({ length: count });

  if (variant === 'kpi') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 animate-pulse">
        {items.map((_, i) => (
          <div key={i} className="p-4 sm:p-5 rounded-3xl bg-slate-950/90 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="h-3 w-24 bg-slate-800 rounded-full" />
              <div className="w-8 h-8 rounded-xl bg-slate-800" />
            </div>
            <div className="flex items-end justify-between">
              <div className="h-7 w-16 bg-slate-800 rounded-lg" />
              <div className="h-3 w-20 bg-slate-800/80 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className="bg-slate-950 border border-slate-800 rounded-3xl p-5 space-y-3 animate-pulse">
        {items.map((_, i) => (
          <div key={i} className="grid grid-cols-4 sm:grid-cols-6 gap-3 py-3 border-b border-slate-800/60 last:border-b-0 items-center">
            <div className="h-3.5 bg-slate-800 rounded-full col-span-2 sm:col-span-1" />
            <div className="h-3 bg-slate-800/80 rounded-full hidden sm:block" />
            <div className="h-3 bg-slate-800/80 rounded-full" />
            <div className="h-3 bg-slate-800/70 rounded-full hidden sm:block" />
            <div className="h-5 w-16 bg-slate-800 rounded-full" />
            <div className="h-7 w-20 bg-slate-800 rounded-xl justify-self-end" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
      {items.map((_, i) => (
        <div key={i} className="bg-slate-950 border border-slate-800 rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-5 w-28 bg-slate-800 rounded-full" />
            <div className="h-3 w-16 bg-slate-800 rounded-full" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-40 bg-slate-800 rounded-md" />
            <div className="h-3 w-32 bg-slate-800/80 rounded-md" />
          </div>
          <div className="h-10 bg-slate-900 border border-slate-800 rounded-xl" />
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <div className="h-5 w-20 bg-slate-800 rounded-md" />
            <div className="flex gap-2">
              <div className="h-6 w-16 bg-slate-800 rounded-lg" />
              <div className="h-6 w-16 bg-slate-800 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
