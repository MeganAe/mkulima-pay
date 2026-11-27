import type { WithSpringConfig } from 'react-native-reanimated';

/**
 * Calibrated Material Design 3 Expressive spring physics presets
 * for tactile navigation transitions and interactive surfaces.
 */
export const M3_SPRINGS: Record<'tabSwitch' | 'viewEnter' | 'modalPop' | 'tactilePress', WithSpringConfig> = {
  tabSwitch: {
    damping: 22,
    stiffness: 260,
    mass: 0.82,
    overshootClamping: false,
  },
  viewEnter: {
    damping: 20,
    stiffness: 220,
    mass: 0.88,
    overshootClamping: false,
  },
  modalPop: {
    damping: 18,
    stiffness: 260,
    mass: 0.78,
    overshootClamping: false,
  },
  tactilePress: {
    damping: 15,
    stiffness: 300,
    mass: 0.75,
  },
};

const TAB_PATH_ORDER: Record<string, number> = {
  '/': 0,
  '/index': 0,
  '/credit': 1,
  '/history': 2,
  '/profile': 3,
};

let lastTrackedTabIndex = 0;

export function resolveTabIndex(pathname: string, segments: string[]): number | null {
  if (segments[0] !== '(tabs)') {
    return null;
  }
  const segName = segments[1] ?? 'index';
  if (segName === 'index') return 0;
  if (segName === 'credit') return 1;
  if (segName === 'history') return 2;
  if (segName === 'profile') return 3;

  return TAB_PATH_ORDER[pathname] ?? 0;
}

export function consumeTabTransitionDirection(currentIndex: number): -1 | 0 | 1 {
  if (currentIndex === lastTrackedTabIndex) {
    return 0;
  }
  const direction: -1 | 1 = currentIndex > lastTrackedTabIndex ? 1 : -1;
  lastTrackedTabIndex = currentIndex;
  return direction;
}
