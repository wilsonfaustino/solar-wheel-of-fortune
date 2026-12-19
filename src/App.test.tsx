import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import App from './App';
import { useNameStore } from './stores/useNameStore';

describe('App - Instruction Text Glitch Effect', () => {
  beforeEach(() => {
    useNameStore.setState({ currentTheme: 'cyan' });
  });

  test('renders instruction text normally with cyan theme', () => {
    render(<App />);

    // With cyan theme (default), should have 1 plain text element
    const instructionElements = screen.queryAllByText('CLICK CENTER TO RANDOMIZE');
    expect(instructionElements).toHaveLength(1);
    // No aria-hidden elements for non-matrix theme
    const hiddenElements = instructionElements.filter(
      (el) => el.getAttribute('aria-hidden') === 'true'
    );
    expect(hiddenElements).toHaveLength(0);
  });

  test('renders instruction text normally with sunset theme', () => {
    useNameStore.setState({
      ...useNameStore.getState(),
      currentTheme: 'sunset',
    });

    render(<App />);

    // With sunset theme, should have 1 plain text element
    const instructionElements = screen.queryAllByText('CLICK CENTER TO RANDOMIZE');
    expect(instructionElements).toHaveLength(1);
  });

  test('applies glitch effect with matrix theme', () => {
    useNameStore.setState({
      ...useNameStore.getState(),
      currentTheme: 'matrix',
    });

    render(<App />);

    // With GlitchText, there should be 3 spans: main + 2 glitch layers
    const instructionElements = screen.queryAllByText('CLICK CENTER TO RANDOMIZE');
    expect(instructionElements).toHaveLength(3);

    // Check for aria-hidden glitch layers (2 out of 3 should be aria-hidden)
    const hiddenElements = instructionElements.filter(
      (el) => el.getAttribute('aria-hidden') === 'true'
    );
    expect(hiddenElements).toHaveLength(2);

    // The first (visible) element should not be aria-hidden
    expect(instructionElements[0].getAttribute('aria-hidden')).toBeNull();
  });
});

describe('App - Theme Favicon', () => {
  let faviconLink: HTMLLinkElement;

  beforeEach(() => {
    faviconLink = document.createElement('link');
    faviconLink.rel = 'icon';
    document.head.appendChild(faviconLink);
    useNameStore.setState({ currentTheme: 'cyan' });
  });

  afterEach(() => {
    faviconLink.remove();
  });

  test('paints the favicon with the current theme accent and follows theme changes', () => {
    render(<App />);
    expect(decodeURIComponent(faviconLink.href)).toContain('fill="#00FFFF"');

    act(() => {
      useNameStore.setState({ currentTheme: 'sunset' });
    });
    expect(decodeURIComponent(faviconLink.href)).toContain('fill="#FF6B35"');
  });
});
