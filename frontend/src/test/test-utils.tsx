import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import messages from '../../messages/en.json';

// The catalog contains arrays (e.g. pricing.features), which next-intl serves via t.raw but which
// don't fit its strict AbstractIntlMessages type — cast through unknown for the provider prop.
const typedMessages = messages as unknown as ComponentProps<typeof NextIntlClientProvider>['messages'];

function Providers({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <NextIntlClientProvider locale="en" messages={typedMessages}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}

export function renderWithProviders(ui: ReactElement) {
  return render(ui, { wrapper: Providers });
}

export { messages };
