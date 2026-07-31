import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Skeleton, SkeletonCard, SkeletonText } from './Skeleton.tsx';

describe('Skeleton', () => {
  it('renders with aria-hidden true', () => {
    const { container } = render(<Skeleton />);
    const skeleton = container.querySelector('[aria-hidden="true"]');
    expect(skeleton).toBeInTheDocument();
  });

  it('has pulse animation by default', () => {
    const { container } = render(<Skeleton />);
    const skeleton = container.firstChild as HTMLElement;
    expect(skeleton.className).toContain('animate-pulse');
  });

  it('disables animation under reduced motion', () => {
    const { container } = render(<Skeleton />);
    const skeleton = container.firstChild as HTMLElement;
    expect(skeleton.className).toContain('motion-reduce:animate-none');
  });

  it('accepts custom className', () => {
    const { container } = render(<Skeleton className="h-12 w-48" />);
    const skeleton = container.firstChild as HTMLElement;
    expect(skeleton.className).toContain('h-12');
    expect(skeleton.className).toContain('w-48');
  });

  it('forwards native div props', () => {
    const { container } = render(<Skeleton data-testid="skeleton" />);
    const skeleton = container.querySelector('[data-testid="skeleton"]');
    expect(skeleton).toBeInTheDocument();
  });
});

describe('SkeletonText', () => {
  it('renders with text height', () => {
    const { container } = render(<SkeletonText />);
    const skeleton = container.firstChild as HTMLElement;
    expect(skeleton.className).toContain('h-4');
  });

  it('accepts additional className', () => {
    const { container } = render(<SkeletonText className="w-64" />);
    const skeleton = container.firstChild as HTMLElement;
    expect(skeleton.className).toContain('h-4');
    expect(skeleton.className).toContain('w-64');
  });
});

describe('SkeletonCard', () => {
  it('renders with card dimensions', () => {
    const { container } = render(<SkeletonCard />);
    const skeleton = container.firstChild as HTMLElement;
    expect(skeleton.className).toContain('h-48');
    expect(skeleton.className).toContain('w-full');
    expect(skeleton.className).toContain('rounded-lg');
  });

  it('accepts additional className', () => {
    const { container } = render(<SkeletonCard className="h-64" />);
    const skeleton = container.firstChild as HTMLElement;
    expect(skeleton.className).toContain('h-64');
    expect(skeleton.className).toContain('w-full');
  });
});
