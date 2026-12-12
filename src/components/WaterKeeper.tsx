import type { RefObject } from 'react';
import keeperAsset from '@/assets/models/cute-boy-hero.glb.asset.json';
import { KEEPER_HOME, waterKnob } from '@/game/sim/keeper';
import type { MiningRuntime } from '@/game/sim/mining-runtime';
import { LeverAttendant, type AttendantSpec } from './LeverAttendant';
import { formatClock, usePlans } from '@/game/plans';

// A different person from the hard-hat miner: bare-headed, red hair, blue
// water-crew shirt and navy trousers.
const KEEPER: AttendantSpec = {
  model: keeperAsset.url, label: 'Water keeper', testId: 'water-keeper',
  palette: { Skin: '#e2a67c', Shirt: '#2f8fe0', Pants: '#26365a', Belt: '#f2c230', Hair: '#b5442a' },
  home: KEEPER_HOME, state: runtime => runtime.keeper, knob: waterKnob,
  gripDepth: -.6, walksWhilePushing: false, natural: true,
};

export function WaterKeeper({ runtime }: { runtime: RefObject<MiningRuntime> }) {
  const { boost } = usePlans();
  return <LeverAttendant runtime={runtime} spec={KEEPER}
    badge={boost && <div className="plan-timer" data-testid="water-timer" data-running={boost.running}>{formatClock(boost.remainingMs)}</div>} />;
}
