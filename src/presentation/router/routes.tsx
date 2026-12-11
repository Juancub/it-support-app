import type { RouteObject } from 'react-router-dom';
import { AppLayout } from '@/presentation/components/layout/AppLayout';
import { CreateSupportRequestPage } from '@/presentation/pages/CreateSupportRequestPage';
import { NotFoundPage } from '@/presentation/pages/NotFoundPage';
import { SupportRequestDetailPage } from '@/presentation/pages/SupportRequestDetailPage';
import { SupportRequestListPage } from '@/presentation/pages/SupportRequestListPage';

export const appRoutes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <SupportRequestListPage /> },
      { path: 'requests/new', element: <CreateSupportRequestPage /> },
      { path: 'requests/:id', element: <SupportRequestDetailPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
