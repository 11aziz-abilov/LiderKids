'use client';

import React, { useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import type { EquippedItems, GradeLevel } from '@/types';
import FullBodyLionCharacter, { type LionAction } from './FullBodyLionCharacter';

// Three.js is heavy, so it is only downloaded where the 3D lion is shown
const LionCanvas = dynamic(() => import('./lion3d/LionCanvas'), {
  ssr: false,
  loading: () => <div className="w-full h-full flex items-center justify-center text-5xl animate-pulse">🦁</div>,
});

interface Lion3DProps {
  grade?: GradeLevel;
  gender?: 'boy' | 'girl';
  equipped?: EquippedItems;
  action?: LionAction;
  className?: string;
}

/** 3D mascot. Devices without WebGL get the flat SVG lion instead. */
export default function Lion3D({ grade = 1, gender = 'boy', equipped = {}, action = 'idle', className = 'w-72 h-96' }: Lion3DProps) {
  const [failed, setFailed] = useState(false);
  const onError = useCallback(() => setFailed(true), []);

  return (
    <div className={`relative select-none flex items-center justify-center ${className}`}>
      {failed ? (
        <FullBodyLionCharacter grade={grade} gender={gender} equipped={equipped} action={action} size="lg" />
      ) : (
        <LionCanvas grade={grade} gender={gender} equipped={equipped} action={action} onError={onError} />
      )}
    </div>
  );
}
