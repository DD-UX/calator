import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Card, CardBody, CardFooter, CardHeader, CardMedia } from './Card.tsx';

describe('Card', () => {
  it('renders children', () => {
    render(
      <Card>
        <CardBody>Test content</CardBody>
      </Card>,
    );

    expect(screen.getByText('Test content')).toBeTruthy();
  });

  it('applies base styles for inert card', () => {
    render(
      <Card data-testid="card">
        <CardBody>Content</CardBody>
      </Card>,
    );

    const card = screen.getByTestId('card');
    expect(card.className).toContain('bg-surface');
    expect(card.className).toContain('rounded-xl');
    expect(card.className).toContain('shadow-md');
  });

  it('renders as non-interactive by default', () => {
    render(
      <Card data-testid="card">
        <CardBody>Content</CardBody>
      </Card>,
    );

    const card = screen.getByTestId('card');
    // Non-interactive cards are plain divs with no tabindex or role
    expect(card.tagName).toBe('DIV');
    expect(card.getAttribute('tabindex')).toBeNull();
  });

  it('exposes exactly one thing in the tab order when interactive', () => {
    render(
      <Card interactive data-testid="card">
        <CardBody>Content</CardBody>
      </Card>,
    );

    const card = screen.getByTestId('card');
    expect(card.getAttribute('tabindex')).toBe('0');
    expect(card.getAttribute('role')).toBe('article');
  });

  it('exposes stretched link when interactive with nested link', () => {
    render(
      <Card interactive>
        <CardHeader>
          <h2>
            <a href="/stays/example" className="after:absolute after:inset-0">
              Title Link
            </a>
          </h2>
        </CardHeader>
      </Card>,
    );

    const link = screen.getByText('Title Link');
    expect(link.tagName).toBe('A');
    expect(link.className).toContain('after:absolute');
    expect(link.className).toContain('after:inset-0');
  });

  it('renders CardMedia with scrim when enabled', () => {
    render(
      <CardMedia src="https://picsum.photos/400/300" alt="Test image" scrim data-testid="media" />,
    );

    // Located by `[data-scrim]`, not by `[aria-hidden="true"]`: the scrim is not the only
    // decorative element inside CardMedia — the image's loading placeholder is aria-hidden
    // too — so the broader selector would pass whether or not a scrim was ever rendered.
    const scrim = document.querySelector('[data-scrim]');
    expect(scrim).toBeInTheDocument();
    expect(scrim).toHaveAttribute('aria-hidden', 'true');
    // A scrim that intercepted clicks would swallow the stretched link underneath it,
    // which is the failure mode that makes a whole card look broken.
    expect(scrim).toHaveClass('pointer-events-none');
  });

  it('renders CardMedia without scrim by default', () => {
    const { container } = render(
      <CardMedia src="https://picsum.photos/400/300" alt="Test image" />,
    );

    expect(container.querySelector('[data-scrim]')).toBeNull();
  });

  it('renders all compound parts', () => {
    render(
      <Card>
        <CardMedia src="https://picsum.photos/400/300" alt="Test image" />
        <CardHeader>Header content</CardHeader>
        <CardBody>Body content</CardBody>
        <CardFooter>Footer content</CardFooter>
      </Card>,
    );

    expect(screen.getByText('Header content')).toBeTruthy();
    expect(screen.getByText('Body content')).toBeTruthy();
    expect(screen.getByText('Footer content')).toBeTruthy();
    expect(screen.getByAltText('Test image')).toBeTruthy();
  });

  it('merges consumer className', () => {
    render(
      <Card className="custom-class" data-testid="card">
        <CardBody>Content</CardBody>
      </Card>,
    );

    const card = screen.getByTestId('card');
    expect(card.className).toContain('custom-class');
    expect(card.className).toContain('bg-surface');
  });
});
