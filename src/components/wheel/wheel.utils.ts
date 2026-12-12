import { WHEEL_CONFIG } from '../../constants/defaults';

// ponytail: 32-bit draw, so index selection is biased by ~namesLength / 2^32. Rejection-sample if that ever matters.
const randomFloat = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

const calculateSpinsValue = () =>
  WHEEL_CONFIG.minSpins + randomFloat() * (WHEEL_CONFIG.maxSpins - WHEEL_CONFIG.minSpins);

// Unavailable names keep their positions on the wheel but cannot win.
export const calculateTargetRotation = (
  rotation: number,
  namesLength: number,
  selectableIndices?: number[]
): { targetRotation: number; finalIndex: number } => {
  const spins = calculateSpinsValue();
  const finalIndex = selectableIndices
    ? selectableIndices[Math.floor(randomFloat() * selectableIndices.length)]
    : Math.floor(randomFloat() * namesLength);
  const degreesPerName = 360 / namesLength;

  // Name at finalIndex starts at: -90 + finalIndex * degreesPerName
  // To land at 0°, the wheel rotation must be: 90 - finalIndex * degreesPerName
  const landingRotation = 90 - finalIndex * degreesPerName;

  // Normalize current rotation to find how many full spins we've done
  const currentFullSpins = Math.floor(rotation / -360);

  // Calculate target: enough full spins + the exact landing position
  const fullSpinsDegrees = (currentFullSpins + Math.ceil(spins)) * -360;
  const targetRotation = fullSpinsDegrees + landingRotation;
  return { targetRotation, finalIndex };
};
