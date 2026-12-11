import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { appRoutes } from '@/presentation/router/routes';

const router = createBrowserRouter(appRoutes);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
