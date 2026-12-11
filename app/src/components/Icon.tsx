import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors } from '@/theme';

/** Iconos de trazo del diseño (cuadrícula 24×24, trazo 1,9). */
const paths = {
  home: (
    <>
      <Path d="m3 10 9-7 9 7" />
      <Path d="M5 9v11h14V9M9 20v-6h6v6" />
    </>
  ),
  study: (
    <>
      <Path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H11v18H7.5A3.5 3.5 0 0 0 4 23z" />
      <Path d="M20 5.5A3.5 3.5 0 0 0 16.5 2H13v18h3.5a3.5 3.5 0 0 1 3.5 3z" />
    </>
  ),
  chart: <Path d="M4 20V10m6 10V4m6 16v-7m5 7H2" />,
  user: (
    <>
      <Circle cx="12" cy="8" r="4" />
      <Path d="M4 21c.8-4 3.5-6 8-6s7.2 2 8 6" />
    </>
  ),
  flame: (
    <Path d="M13 22c4-1 7-4 7-8 0-3-1.5-6-5-9 .2 3-1 5-3 6 0-4-2-7-4-9 .3 4-4 7-4 12 0 4 3 7 7 8-1-1.8-.5-4 1-5.5 0 2 1.5 3 2 4 .3.7 0 1.2-1 1.5Z" />
  ),
  leaf: (
    <>
      <Path d="M20 4C10 4 5 9 5 15c0 3 2 5 5 5 6 0 10-6 10-16Z" />
      <Path d="M4 21c3-5 7-8 12-11" />
    </>
  ),
  paw: (
    <>
      <Circle cx="7" cy="7" r="2" />
      <Circle cx="17" cy="7" r="2" />
      <Circle cx="4" cy="13" r="2" />
      <Circle cx="20" cy="13" r="2" />
      <Path d="M8 20c-2-2-1-7 4-7s6 5 4 7c-2 2-6 2-8 0Z" />
    </>
  ),
  mushroom: (
    <>
      <Path d="M5 11a7 7 0 0 1 14 0Z" />
      <Path d="M10 11v3c0 4-2 5-2 7h8c0-2-2-3-2-7v-3" />
    </>
  ),
  mountain: (
    <>
      <Path d="m3 20 7-13 4 7 2-3 5 9Z" />
      <Path d="m8 11 2 2 2-2" />
    </>
  ),
  diamond: (
    <>
      <Path d="m12 22 9-12-4-6H7l-4 6Z" />
      <Path d="m3 10 18 0M7 4l5 18 5-18" />
    </>
  ),
  fossil: (
    <>
      <Path d="M12 20a8 8 0 1 1 8-8c0 4-3 6-6 6-3 0-5-2-5-4s1-4 4-4c2 0 3 1 3 3" />
      <Circle cx="13" cy="13" r="1" />
    </>
  ),
  arrow: <Path d="m9 18 6-6-6-6" />,
  up: <Path d="m6 15 6-6 6 6" />,
  down: <Path d="m6 9 6 6 6-6" />,
  back: <Path d="m15 18-6-6 6-6" />,
  close: <Path d="M6 6l12 12M18 6 6 18" />,
  check: <Path d="m5 12 4 4L19 6" />,
  logout: <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9" />,
  trash: <Path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 5v6m4-6v6" />,
  mail: <Path d="M3 5h18v14H3zM3 6l9 7 9-7" />,
  download: <Path d="M12 3v12m-5-5 5 5 5-5M4 21h16" />,
  lock: (
    <>
      <Rect x="5" y="10" width="14" height="11" rx="2" />
      <Path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  flag: (
    <>
      <Path d="M5 22V3" />
      <Path d="M5 4h12l-2 4 2 4H5" />
    </>
  ),
  target: (
    <>
      <Circle cx="12" cy="12" r="9" />
      <Circle cx="12" cy="12" r="5" />
      <Circle cx="12" cy="12" r="1" />
    </>
  ),
  clock: (
    <>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M12 7v6l4 2" />
    </>
  ),
  shield: (
    <>
      <Path d="M12 22s8-3 8-10V5l-8-3-8 3v7c0 7 8 10 8 10Z" />
      <Path d="m9 12 2 2 4-5" />
    </>
  ),
  settings: (
    <>
      <Circle cx="12" cy="12" r="3" />
      <Path d="M19 15l2 2-4 4-2-2M9 5 7 3 3 7l2 2m14 0 2-2-4-4-2 2M9 19l-2 2-4-4 2-2" />
    </>
  ),
  crown: (
    <>
      <Path d="m3 7 4 4 5-7 5 7 4-4-2 12H5Z" />
      <Path d="M5 22h14" />
    </>
  ),
  spark: (
    <>
      <Path d="m12 2 1.5 6.5L20 10l-6.5 1.5L12 18l-1.5-6.5L4 10l6.5-1.5Z" />
      <Path d="m19 17 .7 2.3L22 20l-2.3.7L19 23l-.7-2.3L16 20l2.3-.7Z" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof paths;

interface Props {
  name: IconName;
  size?: number;
  color?: string;
}

/** Icono decorativo: quien lo usa pone la etiqueta accesible al elemento pulsable. */
export function Icon({ name, size = 22, color = colors.text }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </Svg>
  );
}
