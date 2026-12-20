import { m, useReducedMotion } from 'motion/react';
import { forwardRef, useCallback, useImperativeHandle, useState } from 'react';
import { ANIMATION_CONFIG, WHEEL_CONFIG } from '../../constants/defaults';
import { useSpinSound } from '../../hooks';
import { useLocalDay } from '../../hooks/useLocalDay';
import type { Name, SelectionRecord } from '../../types/name';
import { isUnavailableToday } from '../../utils/name';
import { CenterButton } from './CenterButton';
import { NameLabel } from './NameLabel';
import { calculateTargetRotation } from './wheel.utils';

interface RadialWheelProps {
  names: Name[];
  onSelect: (name: Name) => void;
  onManage?: () => void;
  roster?: Name[];
  latestPick?: SelectionRecord;
  getSpinNames?: () => Name[];
}

export interface RadialWheelRef {
  spin: () => void;
  clearSelection: (id?: string) => void;
}

export const RadialWheel = forwardRef<RadialWheelRef, RadialWheelProps>(
  function RadialWheelComponent(
    { names, onSelect, onManage, roster, latestPick, getSpinNames },
    ref
  ) {
    const [rotation, setRotation] = useState(0);
    const [picked, setPicked] = useState<Name | null>(null);
    // A reset, deletion or newer volunteer/remote pick supersedes the result.
    // Auto-exclusion only removes the spoke.
    const winner = roster
      ? roster.find(
          (name) =>
            name.id === picked?.id &&
            name.selectionCount > 0 &&
            (!latestPick || latestPick.nameId === name.id)
        )
      : picked;
    // The wheel draws the names it started with, so an exclusion mid-spin cannot shift the pick
    const [activeSpin, setActiveSpin] = useState<{
      wheelNames: Name[];
      pickedIndex: number;
    } | null>(null);
    const shouldReduceMotion = useReducedMotion();
    const { playSpinSound } = useSpinSound();

    const isSpinning = activeSpin !== null;
    const wheelNames = activeSpin?.wheelNames ?? names;
    const today = useLocalDay();
    const count = names.filter((name) => !isUnavailableToday(name, today)).length;

    const handleSpin = useCallback(() => {
      if (isSpinning) return;
      const candidates = getSpinNames?.() ?? names;
      // Read today at spin time so a tab left open overnight drops yesterday's marks
      const selectableIndices = candidates.flatMap((name, index) =>
        isUnavailableToday(name) ? [] : [index]
      );
      if (selectableIndices.length === 0) return;

      playSpinSound();
      setPicked(null);

      const { targetRotation, finalIndex } = calculateTargetRotation(
        rotation,
        candidates.length,
        selectableIndices
      );

      setActiveSpin({ wheelNames: candidates, pickedIndex: finalIndex });
      setRotation(targetRotation);
    }, [isSpinning, names, rotation, playSpinSound, getSpinNames]);

    useImperativeHandle(
      ref,
      () => ({
        spin: handleSpin,
        clearSelection: (id) =>
          setPicked((current) => (!id || current?.id === id ? null : current)),
      }),
      [handleSpin]
    );

    return (
      <div className="wheel-face">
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
            const selectedName = names.find((name) => name.id === pickedId);
            if (!selectedName || isUnavailableToday(selectedName)) return;
            setPicked(selectedName);
            onSelect(selectedName);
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
              stroke="var(--color-accent-40)"
              strokeWidth="0.5"
            />
            <circle
              cx="250"
              cy="250"
              r="116"
              fill="none"
              stroke="var(--color-text)"
              strokeOpacity=".1"
            />
            <circle
              cx="250"
              cy="250"
              r="128"
              fill="none"
              stroke="var(--color-accent-50)"
              strokeWidth="4"
              strokeDasharray="0.8 7.24"
            />
            <circle
              cx="250"
              cy="250"
              r="237"
              fill="none"
              stroke="var(--color-text)"
              strokeOpacity=".3"
              strokeDasharray="1 6"
            />
            <g id="names-container">
              {wheelNames.map((name, index) => {
                const isUnavailable = isUnavailableToday(name, today);
                return (
                  <NameLabel
                    key={name.id}
                    name={name.value}
                    index={index}
                    totalNames={wheelNames.length}
                    rotation={rotation}
                    isSelected={winner?.id === name.id && !isUnavailable}
                    isUnavailable={isUnavailable}
                  />
                );
              })}
            </g>
          </svg>
        </m.div>

        <CenterButton
          onClick={handleSpin}
          isSpinning={isSpinning}
          disabled={count === 0}
          count={count}
          winner={winner?.value}
          onManage={onManage}
          empty={(roster ?? names).length === 0}
        />
      </div>
    );
  }
);
