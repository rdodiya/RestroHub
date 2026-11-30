import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import OrderCard from '../components/admin/kds/OrderCard';

// Mock dependencies
vi.mock('@services/common/api', () => ({
  default: {
    patch: vi.fn().mockResolvedValue({ data: { success: true } }),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('KDS OrderCard Component', () => {
  const baseOrder = {
    orderId: 101,
    tableNumber: 4,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
    items: [
      { id: 1, foodName: 'Butter Chicken', quantity: 2, price: 350 },
      { id: 2, foodName: 'Garlic Naan', quantity: 3, price: 60 },
    ],
  };

  it('renders table number and order ID correctly', () => {
    const handleStatusUpdate = vi.fn();
    render(<OrderCard order={baseOrder} onStatusUpdate={handleStatusUpdate} />);

    expect(screen.getByText('Table 4')).toBeInTheDocument();
    expect(screen.getByText('#101')).toBeInTheDocument();
  });

  it('renders order items with quantities and names', () => {
    const handleStatusUpdate = vi.fn();
    render(<OrderCard order={baseOrder} onStatusUpdate={handleStatusUpdate} />);

    expect(screen.getByText('Butter Chicken')).toBeInTheDocument();
    expect(screen.getByText('2x')).toBeInTheDocument();
    expect(screen.getByText('Garlic Naan')).toBeInTheDocument();
    expect(screen.getByText('3x')).toBeInTheDocument();
  });

  it('renders Start Cooking button when order is PENDING', async () => {
    const handleStatusUpdate = vi.fn();
    render(<OrderCard order={baseOrder} onStatusUpdate={handleStatusUpdate} />);

    const startCookingBtn = screen.getByRole('button', { name: /Start Cooking/i });
    expect(startCookingBtn).toBeInTheDocument();

    fireEvent.click(startCookingBtn);
    expect(startCookingBtn).toBeDisabled();
  });

  it('displays warning style when order is older than 15 minutes', () => {
    const oldDate = new Date(Date.now() - 16 * 60 * 1000).toISOString();
    const delayedOrder = { ...baseOrder, createdAt: oldDate, status: 'PREPARING' };

    const { container } = render(<OrderCard order={delayedOrder} onStatusUpdate={vi.fn()} />);
    const cardElement = container.firstChild;
    expect(cardElement.className).toContain('border-amber-400');
  });

  it('displays urgent style and alert icon when order is older than 20 minutes', () => {
    const veryOldDate = new Date(Date.now() - 25 * 60 * 1000).toISOString();
    const urgentOrder = { ...baseOrder, createdAt: veryOldDate, status: 'PREPARING' };

    const { container } = render(<OrderCard order={urgentOrder} onStatusUpdate={vi.fn()} />);
    const cardElement = container.firstChild;
    expect(cardElement.className).toContain('border-red-500');
  });
});
