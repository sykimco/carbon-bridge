import { RouterProvider } from 'react-router-dom';

import { PrototypeProvider } from './PrototypeContext';
import { router } from './router';

export default function App() {
  return (
    <PrototypeProvider>
      <RouterProvider router={router} />
    </PrototypeProvider>
  );
}
