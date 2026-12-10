import { RegionStep } from '@/components/RegionStep';
import { getCatalog } from '@/core';
import { setRegions } from '@/session/store';

/** Bienvenida: solo la primera vez, mientras no haya comunidad elegida (ver _layout). */
export default function WelcomeScreen() {
  const catalog = getCatalog();

  return (
    <RegionStep
      catalog={catalog}
      initial={[]}
      // Al guardar, la raíz deja de permitir la bienvenida y lleva al inicio.
      onDone={setRegions}
    />
  );
}
