import { m, useReducedMotion } from 'motion/react';
import { forwardRef, useCallback, useImperativeHandle, useState } from 'react';
import { ANIMATION_CONFIG, WHEEL_CONFIG } from '../../constants/defaults';
import { useSpinSound } from '../../hooks';
import { useNameStore } from '../../stores/useNameStore';
import type { Name } from '../../types/name';
import { isUnavailableToday } from '../../utils/name';
import { CenterButton } from './CenterButton';
import { NameLabel } from './NameLabel';
import { calculateTargetRotation } from './wheel.utils';

interface RadialWheelProps {
  names: Name[];
  onSelect: (name: Name) => void;
}

export interface RadialWheelRef {
  spin: () => void;
  clearSelection: () => void;
}

export const RadialWheel = forwardRef<RadialWheelRef, RadialWheelProps>(
  function RadialWheelComponent({ names, onSelect }, ref) {
    const [rotation, setRotation] = useState(0);
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
    // The wheel draws the names it started with, so an exclusion mid-spin cannot shift the pick
    const [activeSpin, setActiveSpin] = useState<{
      wheelNames: Name[];
      pickedIndex: number;
    } | null>(null);
    const recordSelection = useNameStore((state) => state.recordSelection);
    const shouldReduceMotion = useReducedMotion();
    const { playSpinSound } = useSpinSound();

    const isSpinning = activeSpin !== null;
    const wheelNames = activeSpin?.wheelNames ?? names;
    const hasSelectableNames = names.some((name) => !isUnavailableToday(name));

    const handleSpin = useCallback(() => {
      // Read today at spin time so a tab left open overnight drops yesterday's marks
      const selectableIndices = names.flatMap((name, index) =>
        isUnavailableToday(name) ? [] : [index]
      );
      if (isSpinning || selectableIndices.length === 0) return;

      playSpinSound();
      setSelectedIndex(null);

      const { targetRotation, finalIndex } = calculateTargetRotation(
        rotation,
        names.length,
        selectableIndices
      );

      setActiveSpin({ wheelNames: names, pickedIndex: finalIndex });
      setRotation(targetRotation);
    }, [isSpinning, names, rotation, playSpinSound]);

    useImperativeHandle(
      ref,
      () => ({
        spin: handleSpin,
        clearSelection: () => setSelectedIndex(null),
      }),
      [handleSpin]
    );

    return (
      <div className="relative w-full aspect-square flex items-center justify-center sm:max-w-[500px] lg:max-w-[900px]">
        <m.div
          className="absolute inset-0 flex items-center justify-center"
          animate={{ rotate: rotation }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : {
                  type: 'spring',
                  damping: ANIMATION_CONFIG.spring.damping,
                  stiffness: ANIMATION_CONFIG.spring.stiffness,
                  mass: ANIMATION_CONFIG.spring.mass,
                  velocity: ANIMATION_CONFIG.spring.velocity,
                }
          }
          onAnimationComplete={() => {
            if (!activeSpin) return;
            const pickedId = activeSpin.wheelNames[activeSpin.pickedIndex].id;
            setActiveSpin(null);
            // Excluded, deleted, or marked unavailable from the sidebar while the wheel was spinning
            const selectedIndexNow = names.findIndex((name) => name.id === pickedId);
            const selectedName = names[selectedIndexNow];
            if (!selectedName || isUnavailableToday(selectedName)) return;
            setSelectedIndex(selectedIndexNow);
            onSelect(selectedName);
            recordSelection(selectedName.value, selectedName.id, 'wheel');
          }}
        >
          <svg
            className="absolute w-full h-full"
            viewBox={`0 0 ${WHEEL_CONFIG.svgSize} ${WHEEL_CONFIG.svgSize}`}
          >
            <title>Wheel of Fortune with names</title>
            <circle
              cx={WHEEL_CONFIG.centerOffset}
              cy={WHEEL_CONFIG.centerOffset}
              r={WHEEL_CONFIG.circleRadius}
              fill="none"
              stroke="rgba(255, 255, 255, 0.15)"
              strokeWidth="0.5"
            />
            <g id="names-container">
              {wheelNames.map((name, index) => {
                const isUnavailable = isUnavailableToday(name);
                return (
                  <NameLabel
                    key={name.id}
                    name={name.value}
                    index={index}
                    totalNames={wheelNames.length}
                    isSelected={selectedIndex === index && !isUnavailable}
                    isUnavailable={isUnavailable}
                  />
                );
              })}
            </g>
          </svg>
        </m.div>

        <CenterButton onClick={handleSpin} isSpinning={isSpinning} disabled={!hasSelectableNames} />
      </div>
    );
  }
);
