import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Badge } from './Badge.tsx';

describe('Badge', () => {
  it('renders with text content', () => {
    render(<Badge>Test badge</Badge>);
    expect(screen.getByText('Test badge')).toBeInTheDocument();
  });

  it('renders as a span element', () => {
    const { container } = render(<Badge>Badge</Badge>);
    expect(container.querySelector('span')).toBeInTheDocument();
  });

  it('applies neutral variant by default', () => {
    render(<Badge>Default</Badge>);
    const badge = screen.getByText('Default');
    expect(badge.className).toContain('bg-surface-raised');
  });

  it('applies accent variant styles', () => {
    render(<Badge variant="accent">Accent</Badge>);
    const badge = screen.getByText('Accent');
    expect(badge.className).toContain('bg-accent-soft');
    expect(badge.className).toContain('text-accent');
  });

  it('applies success variant styles', () => {
    render(<Badge variant="success">Success</Badge>);
    const badge = screen.getByText('Success');
    expect(badge.className).toContain('text-success');
  });

  it('applies warning variant styles', () => {
    render(<Badge variant="warning">Warning</Badge>);
    const badge = screen.getByText('Warning');
    expect(badge.className).toContain('text-warning');
  });

  it('applies danger variant styles', () => {
    render(<Badge variant="danger">Danger</Badge>);
    const badge = screen.getByText('Danger');
    expect(badge.className).toContain('text-danger');
  });

  // Asserted as a whole class rather than with `toContain`, because `text-gold` is a
  // prefix of `text-gold-ink`: a substring check passes for either and so cannot tell
  // the accessible variant from the one that fails contrast.
  it('applies gold variant styles, taking its text color from the ink sibling', () => {
    render(<Badge variant="gold">Gold</Badge>);
    const classes = screen.getByText('Gold').className.split(' ');
    expect(classes).toContain('bg-gold-soft');
    expect(classes).toContain('text-gold-ink');
    expect(classes).not.toContain('text-gold');
  });

  it('accepts custom className', () => {
    render(<Badge className="custom-class">Badge</Badge>);
    const badge = screen.getByText('Badge');
    expect(badge.className).toContain('custom-class');
  });

  it('forwards native span props', () => {
    render(
      <Badge data-testid="badge" title="Badge title">
        Badge
      </Badge>,
    );
    const badge = screen.getByTestId('badge');
    expect(badge).toHaveAttribute('title', 'Badge title');
  });
});
