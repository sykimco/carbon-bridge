import { RouterProvider } from 'react-router-dom';

import { PrototypeProvider } from './PrototypeContext';
import { AuthProvider } from './AuthContext';
import { router } from './router';

export default function App() {
  return (
    <AuthProvider>
      <PrototypeProvider>
        <RouterProvider router={router} />
      </PrototypeProvider>
    </AuthProvider>
  );
}
