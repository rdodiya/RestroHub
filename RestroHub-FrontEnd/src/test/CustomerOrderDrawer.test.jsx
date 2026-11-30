import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import CustomerOrderDrawer from '../components/customer/CustomerOrderDrawer';
import * as CustomerOrderContext from '@context/CustomerOrderContext.jsx';

// Mock context hook
vi.mock('@context/CustomerOrderContext.jsx', () => ({
  useCustomerOrder: vi.fn(),
}));

describe('CustomerOrderDrawer Component', () => {
  const mockContextValues = {
    tableInfo: { tableNumber: 5 },
    cart: {
      '1': {
        item: { foodId: 1, name: 'Paneer Butter Masala', price: 280 },
        quantity: 2,
        specialRequest: '',
      },
      '2': {
        item: { foodId: 2, name: 'Tandoori Roti', price: 25 },
        quantity: 4,
        specialRequest: '',
      },
    },
    updateQuantity: vi.fn(),
    updateSpecialRequest: vi.fn(),
    clearCart: vi.fn(),
    totalItemsCount: 6,
    totalAmount: 660,
    isCartOpen: true,
    setIsCartOpen: vi.fn(),
    isSubmitting: false,
    placeOrder: vi.fn().mockResolvedValue({ id: 99 }),
    placedOrder: null,
    setPlacedOrder: vi.fn(),
  };

  it('renders table number and cart items properly', () => {
    vi.spyOn(CustomerOrderContext, 'useCustomerOrder').mockReturnValue(mockContextValues);

    render(<CustomerOrderDrawer />);

    expect(screen.getByText('Your Order')).toBeInTheDocument();
    expect(screen.getByText(/Table #5/)).toBeInTheDocument();
    expect(screen.getByText('Paneer Butter Masala')).toBeInTheDocument();
    expect(screen.getByText('Tandoori Roti')).toBeInTheDocument();
  });

  it('calculates and displays total bill correctly', () => {
    vi.spyOn(CustomerOrderContext, 'useCustomerOrder').mockReturnValue(mockContextValues);

    render(<CustomerOrderDrawer />);

    // Total should show ₹660
    expect(screen.getByText('₹660.00')).toBeInTheDocument();
  });

  it('renders confirmation view when order is placed', () => {
    const placedState = {
      ...mockContextValues,
      isCartOpen: false,
      placedOrder: {
        orderId: 99,
        tableNumber: 5,
        totalAmount: 660,
        status: 'PLACED',
      },
    };
    vi.spyOn(CustomerOrderContext, 'useCustomerOrder').mockReturnValue(placedState);

    render(<CustomerOrderDrawer />);

    expect(screen.getByText('Order Confirmed!')).toBeInTheDocument();
    expect(screen.getByText(/#99/)).toBeInTheDocument();
  });

  it('returns null when drawer is closed and no order is placed', () => {
    const closedState = {
      ...mockContextValues,
      isCartOpen: false,
      placedOrder: null,
    };
    vi.spyOn(CustomerOrderContext, 'useCustomerOrder').mockReturnValue(closedState);

    const { container } = render(<CustomerOrderDrawer />);
    expect(container.firstChild).toBeNull();
  });
});
