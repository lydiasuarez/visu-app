import { router } from 'expo-router';
import { useMemo } from 'react';

import { RegionStep } from '@/components/RegionStep';
import { getCatalog } from '@/core';
import { setRegions, useStudy } from '@/session/store';

/** Cambiar de comunidades: solo el paso de elegir, con aspa para cancelar. */
export default function RegionsScreen() {
  const { regionIds } = useStudy();
  const catalog = useMemo(() => getCatalog(), []);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <RegionStep
      catalog={catalog}
      initial={regionIds}
      onDone={(ids) => {
        setRegions(ids);
        close();
      }}
      onCancel={close}
    />
  );
}
