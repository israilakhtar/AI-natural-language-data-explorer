import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-slate-300">
      <Loader2 className="h-7 w-7 animate-spin text-indigo-400" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
