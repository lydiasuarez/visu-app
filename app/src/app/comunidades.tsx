import { useMemo } from 'react';

import { RegionStep } from '@/components/RegionStep';
import { getCatalog } from '@/core';
import { setRegions, useStudy } from '@/session/store';
import { goBack } from '@/components/navigation';

/** Cambiar de comunidades: solo el paso de elegir, con aspa para cancelar. */
export default function RegionsScreen() {
  const { regionIds } = useStudy();
  const catalog = useMemo(() => getCatalog(), []);
  const close = () => goBack('/');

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
