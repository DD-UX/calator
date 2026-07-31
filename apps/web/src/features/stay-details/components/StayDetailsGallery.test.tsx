import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { StayDetailsGallery } from './StayDetailsGallery.tsx';

describe('StayDetailsGallery', () => {
  it('renders nothing when images array is empty', () => {
    // WHY: A stay with no images should not show a broken gallery.
    const { container } = render(<StayDetailsGallery images={[]} name="Test Stay" />);
    expect(container.firstChild).toBeNull();
  });

  it('renders featured image and thumbnails in grid', () => {
    // WHY: Gallery layout is a key visual element; ensure all images are present.
    const images = [
      'https://example.com/1.jpg',
      'https://example.com/2.jpg',
      'https://example.com/3.jpg',
    ];
    render(<StayDetailsGallery images={images} name="Test Stay" />);

    // Featured + 2 thumbnails
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(3);
  });

  it('opens lightbox when an image is clicked', async () => {
    // WHY: The lightbox is the core interaction; verify it opens on click.
    const user = userEvent.setup();
    const images = ['https://example.com/1.jpg', 'https://example.com/2.jpg'];
    render(<StayDetailsGallery images={images} name="Test Stay" />);

    const buttons = screen.getAllByRole('button');
    const firstButton = buttons[0];
    if (!firstButton) throw new Error('No buttons found');
    await user.click(firstButton);

    // Lightbox should now be open with close button
    expect(screen.getByLabelText('Close gallery')).toBeInTheDocument();
  });

  it('closes lightbox when close button is clicked', async () => {
    // WHY: Users must be able to dismiss the lightbox.
    const user = userEvent.setup();
    const images = ['https://example.com/1.jpg'];
    render(<StayDetailsGallery images={images} name="Test Stay" />);

    const buttons = screen.getAllByRole('button');
    const firstButton = buttons[0];
    if (!firstButton) throw new Error('No buttons found');
    await user.click(firstButton);
    const closeButton = screen.getByLabelText('Close gallery');
    await user.click(closeButton);

    // Close button should no longer be in the document (wait for exit animation)
    await waitFor(() => {
      expect(screen.queryByLabelText('Close gallery')).not.toBeInTheDocument();
    });
  });

  it('shows image counter in lightbox', async () => {
    // WHY: The counter helps users navigate multi-image galleries.
    const user = userEvent.setup();
    const images = [
      'https://example.com/1.jpg',
      'https://example.com/2.jpg',
      'https://example.com/3.jpg',
    ];
    render(<StayDetailsGallery images={images} name="Test Stay" />);

    const buttons = screen.getAllByRole('button');
    const firstButton = buttons[0];
    if (!firstButton) throw new Error('No buttons found');
    await user.click(firstButton);

    expect(screen.getByText('1 / 3')).toBeInTheDocument();
  });
});
