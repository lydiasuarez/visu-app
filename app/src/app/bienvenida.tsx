import { Redirect, router } from 'expo-router';
import { useMemo } from 'react';

import { RegionStep } from '@/components/RegionStep';
import { getCatalog } from '@/core';
import { setRegions, useStudy } from '@/session/store';

/** Bienvenida (solo la primera vez, mientras no haya comunidad elegida). */
export default function WelcomeScreen() {
  const { regionIds } = useStudy();
  const catalog = useMemo(() => getCatalog(), []);
  if (regionIds.length > 0) return <Redirect href="/" />;

  return (
    <RegionStep
      catalog={catalog}
      initial={[]}
      onDone={(ids) => {
        setRegions(ids);
        router.replace('/');
      }}
    />
  );
}
