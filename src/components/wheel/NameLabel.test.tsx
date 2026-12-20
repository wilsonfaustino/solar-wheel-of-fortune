import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LABEL_CONFIG } from '../../constants/defaults';
import { NameLabel } from './NameLabel';

function renderLabel(isSelected: boolean, isUnavailable?: boolean) {
  render(
    <svg>
      <title>Wheel</title>
      <NameLabel
        name="ALEX"
        index={0}
        totalNames={4}
        isSelected={isSelected}
        isUnavailable={isUnavailable}
      />
    </svg>
  );
  return screen.getByText('ALEX');
}

describe('NameLabel opacity', () => {
  it('should be fully opaque when selected', () => {
    expect(renderLabel(true, true)).toHaveAttribute('opacity', '1');
  });

  it('should use the unavailable opacity when unavailable and not selected', () => {
    expect(renderLabel(false, true)).toHaveAttribute(
      'opacity',
      String(LABEL_CONFIG.unavailableOpacity)
    );
  });

  it('should use the default opacity otherwise', () => {
    expect(renderLabel(false)).toHaveAttribute('opacity', String(LABEL_CONFIG.defaultOpacity));
  });
});

describe('NameLabel readability', () => {
  it('abbreviates the spoke but keeps the full accessible name', () => {
    const { container } = render(
      <svg>
        <title>Wheel</title>
        <NameLabel name="MARIANA OLIVEIRA" index={0} totalNames={4} isSelected={false} />
      </svg>
    );
    expect(container.querySelector('text')?.firstChild?.textContent).toBe('MARIANA O');
    expect(container.querySelector('text')).toHaveAttribute('aria-label', 'MARIANA OLIVEIRA');
  });

  it('flips a label on the left after landing', () => {
    const { container } = render(
      <svg>
        <title>Wheel</title>
        <NameLabel name="ALEX" index={0} totalNames={4} rotation={-90} isSelected={false} />
      </svg>
    );
    expect(container.querySelector('text')?.getAttribute('transform')).toContain('rotate(180)');
  });
});
