import type { OverlayContext, OverlayState, PanelName } from './overlay-context.types';
import { SHELL_STRINGS } from './shell.strings.constant';

interface Toggle {
  id: string;
  label: string;
  icon: 'xray' | 'layers' | 'note';
  code: string;
  hint: string;
  order: number;
  isOn(state: Readonly<OverlayState>): boolean;
  flip(state: Readonly<OverlayState>): Partial<OverlayState>;
}

function panelToggle(panel: Exclude<PanelName, 'none'>) {
  return {
    isOn: (state: Readonly<OverlayState>) => state.panel === panel,
    flip: (state: Readonly<OverlayState>): Partial<OverlayState> => ({
      panel: state.panel === panel ? 'none' : panel,
    }),
  };
}

const TOGGLES: readonly Toggle[] = [
  {
    id: 'xray',
    label: SHELL_STRINGS.xray,
    icon: 'xray',
    code: 'KeyX',
    hint: 'X',
    order: 20,
    isOn: (state) => state.xray,
    flip: (state) => ({ xray: !state.xray }),
  },
  {
    id: 'layers',
    label: SHELL_STRINGS.layers,
    icon: 'layers',
    code: 'KeyL',
    hint: 'L',
    order: 30,
    ...panelToggle('layers'),
  },
  {
    id: 'notes',
    label: SHELL_STRINGS.notes,
    icon: 'note',
    code: 'KeyN',
    hint: 'N',
    order: 40,
    ...panelToggle('notes'),
  },
];

/**
 * X, L and N and their toolbar buttons only flip state (`xray`, `panel`); the modules that draw
 * the x-ray, the layer tree and the notes panel react to that state.
 */
export function registerToggles(ctx: OverlayContext): void {
  for (const toggle of TOGGLES) {
    const flip = () => ctx.store.set(toggle.flip(ctx.store.get()));
    ctx.onDestroy(
      ctx.toolbar.add({
        id: toggle.id,
        label: toggle.label,
        icon: toggle.icon,
        hint: toggle.hint,
        order: toggle.order,
        pressed: toggle.isOn,
        onClick: flip,
      }),
    );
    ctx.onDestroy(
      ctx.keys.add({
        code: toggle.code,
        when: (state) => state.mode !== 'off',
        run: () => {
          flip();
          return true;
        },
      }),
    );
  }
}
