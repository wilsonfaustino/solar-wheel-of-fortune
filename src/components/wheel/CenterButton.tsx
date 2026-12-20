import { memo } from 'react';

interface CenterButtonProps {
  onClick: () => void;
  isSpinning: boolean;
  disabled: boolean;
  winner?: string;
  count: number;
  onManage?: () => void;
  empty: boolean;
}

function CenterButtonComponent({
  onClick,
  isSpinning,
  disabled,
  winner,
  count,
  onManage,
  empty,
}: Readonly<CenterButtonProps>) {
  const label = winner ? 'Spin again' : 'Spin';
  const needsNames = disabled && !isSpinning;
  const manageLabel = empty ? 'Add names' : 'Manage names';
  const action = needsNames && onManage ? manageLabel : label;
  const status = `${count} eligible`;
  return (
    <div className="wheel-center">
      <div aria-live="polite" aria-atomic="true">
        {winner && (
          <div className="wheel-winner" data-long={winner.length > 24 || undefined}>
            <span className="wheel-caption">Selected</span>
            <strong
              data-testid="wheel-result"
              style={{
                fontSize: `clamp(14px, ${Math.min(7.4, 58 / winner.length)}cqi, 78px)`,
              }}
            >
              {winner}
            </strong>
          </div>
        )}
        {!winner && needsNames && (
          <p>{empty ? 'Add or paste names to start' : 'No one is eligible'}</p>
        )}
        {!needsNames && <p className="wheel-count">{isSpinning ? 'Picking…' : status}</p>}
      </div>
      <button
        type="button"
        aria-label={action}
        onClick={needsNames ? onManage : onClick}
        disabled={isSpinning || (needsNames && !onManage)}
        className="wheel-spin"
      >
        {isSpinning ? 'Spinning…' : action}
      </button>
    </div>
  );
}

export const CenterButton = memo(CenterButtonComponent);
