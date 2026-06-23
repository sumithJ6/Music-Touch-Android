import React from 'react';
import { render } from '@testing-library/react';
import { AppLogo } from './AppLogo';

describe('AppLogo Component', () => {
  it('renders without crashing', () => {
    const { container } = render(<AppLogo />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it('applies default size "md" classes', () => {
    const { container } = render(<AppLogo />);
    const rootDiv = container.firstChild as HTMLElement;
    expect(rootDiv).toHaveClass('w-12', 'h-12', 'rounded-xl');

    const svg = container.querySelector('svg');
    expect(svg).toHaveClass('w-8', 'h-8');
  });

  it('applies "sm" size classes correctly', () => {
    const { container } = render(<AppLogo size="sm" />);
    const rootDiv = container.firstChild as HTMLElement;
    expect(rootDiv).toHaveClass('w-8', 'h-8', 'rounded-lg');

    const svg = container.querySelector('svg');
    expect(svg).toHaveClass('w-5', 'h-5');
  });

  it('applies "lg" size classes correctly', () => {
    const { container } = render(<AppLogo size="lg" />);
    const rootDiv = container.firstChild as HTMLElement;
    expect(rootDiv).toHaveClass('w-20', 'h-20', 'rounded-2xl');

    const svg = container.querySelector('svg');
    expect(svg).toHaveClass('w-12', 'h-12');
  });

  it('applies "xl" size classes correctly', () => {
    const { container } = render(<AppLogo size="xl" />);
    const rootDiv = container.firstChild as HTMLElement;
    expect(rootDiv).toHaveClass('w-32', 'h-32', 'rounded-[28px]');

    const svg = container.querySelector('svg');
    expect(svg).toHaveClass('w-20', 'h-20');
  });

  it('merges custom className with default classes', () => {
    const { container } = render(<AppLogo className="my-custom-class mt-4" />);
    const rootDiv = container.firstChild as HTMLElement;
    expect(rootDiv).toHaveClass('my-custom-class', 'mt-4');
    // Ensure default structural classes are still present
    expect(rootDiv).toHaveClass('relative', 'flex', 'items-center', 'justify-center');
  });

  it('renders animation elements when animate is true (default)', () => {
    const { container } = render(<AppLogo />);
    // When animating, there should be a highlight ring span
    const spans = container.querySelectorAll('span');
    // The second span is the highlight ring
    const highlightRing = Array.from(spans).find(span =>
      span.className.includes('bg-[conic-gradient')
    );
    expect(highlightRing).toBeInTheDocument();

    // The rects should have bounce animation classes
    const rect = container.querySelector('rect');
    expect(rect).toHaveClass('animate-[bounce_1.4s_infinite_ease-in-out]');

    // The circle should have spin animation class
    const circle = container.querySelector('circle');
    expect(circle).toHaveClass('animate-[spin_20s_linear_infinite]');
  });

  it('does not render animation elements when animate is false', () => {
    const { container } = render(<AppLogo animate={false} />);

    // Should NOT have the highlight ring
    const spans = container.querySelectorAll('span');
    const highlightRing = Array.from(spans).find(span =>
      span.className.includes('bg-[conic-gradient')
    );
    expect(highlightRing).toBeUndefined();

    // The rects should NOT have bounce animation classes
    const rect = container.querySelector('rect');
    expect(rect).not.toHaveClass('animate-[bounce_1.4s_infinite_ease-in-out]');
    // Note: React might render the class attribute as empty or omit it entirely depending on exact implementation,
    // so we just assert it doesn't contain the specific animate class.

    // The circle should NOT have spin animation class
    const circle = container.querySelector('circle');
    expect(circle).not.toHaveClass('animate-[spin_20s_linear_infinite]');
  });
});
