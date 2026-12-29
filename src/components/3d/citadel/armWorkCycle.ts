export interface ArmWorkPose {
  baseYaw: number;
  shoulder: number;
  elbow: number;
  payloadY: number;
}

const WORK_CYCLE_SECONDS = 6;
const TURN: ArmWorkPose = { baseYaw: -0.58, shoulder: 0.22, elbow: -0.82, payloadY: 0.04 };
const REACH: ArmWorkPose = { baseYaw: -0.58, shoulder: 0.55, elbow: -1.22, payloadY: 0.04 };
const GRIP: ArmWorkPose = { baseYaw: -0.58, shoulder: 0.48, elbow: -1.08, payloadY: 0 };
const LIFT: ArmWorkPose = { baseYaw: -0.58, shoulder: 0.08, elbow: -0.58, payloadY: 0.18 };
const PLACE: ArmWorkPose = { baseYaw: 0.58, shoulder: 0.52, elbow: -1.18, payloadY: 0.04 };

export const FOUNDRY_ARM_WORK_POSES: readonly ArmWorkPose[] = [TURN, REACH, GRIP, LIFT, PLACE];

export function getArmWorkPose(
  elapsedSeconds: number,
  phaseOffset = 0,
  poses: readonly ArmWorkPose[] = FOUNDRY_ARM_WORK_POSES,
): ArmWorkPose {
  const cycleTime = ((elapsedSeconds + phaseOffset) % WORK_CYCLE_SECONDS + WORK_CYCLE_SECONDS)
    % WORK_CYCLE_SECONDS;
  const phaseProgress = (cycleTime / WORK_CYCLE_SECONDS) * poses.length;
  const from = poses[Math.floor(phaseProgress)];
  const to = poses[(Math.floor(phaseProgress) + 1) % poses.length];
  const phase = phaseProgress % 1;
  const eased = phase * phase * (3 - 2 * phase);

  return {
    baseYaw: from.baseYaw + (to.baseYaw - from.baseYaw) * eased,
    shoulder: from.shoulder + (to.shoulder - from.shoulder) * eased,
    elbow: from.elbow + (to.elbow - from.elbow) * eased,
    payloadY: from.payloadY + (to.payloadY - from.payloadY) * eased,
  };
}
