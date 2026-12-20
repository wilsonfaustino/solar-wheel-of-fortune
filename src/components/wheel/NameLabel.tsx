import { memo } from 'react';
import { LABEL_CONFIG, WHEEL_CONFIG } from '../../constants/defaults';
import { RadialLine } from './RadialLine';

interface NameLabelProps {
  name: string;
  index: number;
  totalNames: number;
  isSelected: boolean;
  isUnavailable?: boolean;
  rotation?: number;
}

// Keep the first name and surname initial together on a short spoke.
function shorten(name: string) {
  const letters = Array.from(name);
  if (letters.length <= 9) return name;
  const words = name.trim().split(/\s+/);
  if (words.length > 1 && words[0].length <= 7) {
    const initial = Array.from(words[words.length - 1])[0];
    return `${words[0]} ${initial}`;
  }
  return `${letters.slice(0, 8).join('').trimEnd()}…`;
}

function NameLabelComponent({
  name,
  index,
  totalNames,
  isSelected,
  isUnavailable,
  rotation = 0,
}: Readonly<NameLabelProps>) {
  const angle = index * (360 / totalNames) - 90;
  const flipped = Math.cos(((angle + rotation) * Math.PI) / 180) < -0.001;
  const { circleRadius, centerOffset, lineLength } = WHEEL_CONFIG;
  const label = shorten(name);
  const fontSize = Math.min(LABEL_CONFIG.defaultFontSize, 800 / totalNames);
  const opacity = isUnavailable ? LABEL_CONFIG.unavailableOpacity : LABEL_CONFIG.defaultOpacity;
  return (
    <g transform={`translate(${centerOffset} ${centerOffset}) rotate(${angle})`} data-index={index}>
      <g transform={`rotate(${180 / totalNames}) translate(${circleRadius + 6} 0)`}>
        <RadialLine isSelected={isSelected} />
      </g>
      <text
        transform={`translate(${circleRadius + lineLength / 2 + 4} 0) rotate(${flipped ? 180 : 0})`}
        textAnchor="middle"
        dominantBaseline="central"
        className="font-mono"
        fontSize={fontSize}
        fontWeight={isSelected ? '600' : '400'}
        fill={isSelected ? 'var(--color-accent)' : 'var(--color-text)'}
        opacity={isSelected ? 1 : opacity}
        data-unavailable={isUnavailable || undefined}
        letterSpacing={label.length > 7 ? 0 : 1.3}
        aria-label={name}
      >
        {label}
        {label !== name && <title>{name}</title>}
      </text>
    </g>
  );
}

export const NameLabel = memo(NameLabelComponent);
