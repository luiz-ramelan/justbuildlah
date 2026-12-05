import React, { Suspense } from 'react';
import { ArenaStudio } from '@/components/ArenaStudio';

export default function ArenaPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
          Loading Gemini Arena...
        </div>
      }
    >
      <ArenaStudio />
    </Suspense>
  );
}
