import React from 'react';

export default function SkeletonCard() {
  return (
    <div className="card-surface p-5 space-y-4">
      <div className="flex items-start gap-4">
        <div className="w-14 h-14 rounded-2xl skeleton shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-5 w-24 rounded-full skeleton" />
          <div className="h-5 w-3/4 rounded-md skeleton" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3.5 w-full rounded skeleton" />
        <div className="h-3.5 w-5/6 rounded skeleton" />
      </div>
      <div className="space-y-2 pt-1">
        <div className="h-3 w-1/2 rounded skeleton" />
        <div className="h-3 w-2/3 rounded skeleton" />
      </div>
      <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
        <div className="space-y-1.5">
          <div className="h-3 w-16 rounded skeleton" />
          <div className="h-6 w-14 rounded skeleton" />
        </div>
        <div className="h-9 w-24 rounded-xl skeleton" />
      </div>
    </div>
  );
}
