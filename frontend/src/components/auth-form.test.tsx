import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/test-utils';

jest.mock('@/i18n/navigation', () => {
  const push = jest.fn();
  const refresh = jest.fn();
  return {
    __esModule: true,
    __push: push,
    __refresh: refresh,
    useRouter: () => ({ push, replace: jest.fn(), refresh }),
    usePathname: () => '/login',
    Link: ({ children, href }: { children: React.ReactNode; href: unknown }) => (
      <a href={typeof href === 'string' ? href : '#'}>{children}</a>
    ),
  };
});

jest.mock('@/lib/api', () => {
  class ApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  }
  return {
    __esModule: true,
    ApiError,
    api: {
      providers: () => Promise.resolve({ google: false, github: false, facebook: false }),
      login: jest.fn(),
      register: jest.fn(),
      oauthUrl: (p: string) => `http://localhost:4000/auth/${p}`,
    },
  };
});

import * as nav from '@/i18n/navigation';
import { api, ApiError } from '@/lib/api';
import { AuthForm } from './auth-form';

const push = (nav as unknown as { __push: jest.Mock }).__push;
const login = api.login as jest.Mock;

describe('AuthForm', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders the login form fields', () => {
    renderWithProviders(<AuthForm mode="login" />);
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument();
  });

  it('puts the email form above the social-login buttons', () => {
    renderWithProviders(<AuthForm mode="login" />);
    const email = screen.getByLabelText('Email');
    const oauth = screen.getByText('Continue with Google');
    // The OAuth button should come AFTER the email field in document order.
    expect(email.compareDocumentPosition(oauth) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows the name field only in register mode', () => {
    const { rerender } = renderWithProviders(<AuthForm mode="login" />);
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument();
    rerender(<AuthForm mode="register" />);
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
  });

  it('navigates to the dashboard on successful login', async () => {
    login.mockResolvedValue({ user: { id: 'u1' } });
    renderWithProviders(<AuthForm mode="login" />);
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(login).toHaveBeenCalledWith({ email: 'a@b.com', password: 'password123' }));
    expect(push).toHaveBeenCalledWith('/dashboard');
  });

  it('surfaces an error message on invalid credentials', async () => {
    login.mockRejectedValue(new ApiError(401, 'auth.invalid_credentials'));
    renderWithProviders(<AuthForm mode="login" />);
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-pass');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
    expect(push).not.toHaveBeenCalled();
  });
});
