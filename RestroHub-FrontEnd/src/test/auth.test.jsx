import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import Login from '../pages/public/Login';

// Mock contexts and external packages
vi.mock('@context/ThemeContext', () => ({
  useTheme: () => ({ isDark: false, toggleTheme: vi.fn() }),
}));

vi.mock('@react-oauth/google', () => ({
  GoogleLogin: () => <button>Google Sign In Mock</button>,
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@services/common/authStorage', () => ({
  clearRememberedUsername: vi.fn(),
  getRememberedUsername: vi.fn().mockReturnValue(''),
  setRememberedUsername: vi.fn(),
  storeAuthSession: vi.fn(),
}));

describe('Auth - Login Component', () => {
  const renderLogin = () => {
    return render(
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    );
  };

  it('renders login form with username and password fields', () => {
    renderLogin();

    expect(screen.getByLabelText(/Email or Username/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Minimum 8 characters/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Sign In$/i })).toBeInTheDocument();
  });

  it('shows validation errors when submitting empty form', async () => {
    const { container } = renderLogin();

    const form = container.querySelector('form');
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByText('Email or username is required')).toBeInTheDocument();
      expect(screen.getByText('Password is required')).toBeInTheDocument();
    });
  });

  it('allows user to type into email and password inputs', () => {
    renderLogin();

    const usernameInput = screen.getByLabelText(/Email or Username/i);
    const passwordInput = screen.getByPlaceholderText(/Minimum 8 characters/i);

    fireEvent.change(usernameInput, { target: { value: 'owner@restroly.com' } });
    fireEvent.change(passwordInput, { target: { value: 'Secret123!' } });

    expect(usernameInput.value).toBe('owner@restroly.com');
    expect(passwordInput.value).toBe('Secret123!');
  });
});
