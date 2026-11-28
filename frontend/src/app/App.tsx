import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { PrototypeProvider } from './PrototypeContext';
import { router } from './router';

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PrototypeProvider>
        <RouterProvider router={router} />
      </PrototypeProvider>
    </QueryClientProvider>
  );
}
