import React, { lazy } from 'react';
import { Route, useNavigate } from 'react-router-dom';

const AdminDashboardLayout = lazy(() => import('./Admin/AdminDashbordLayout'));
const AdminOverview = lazy(() => import('./Admin/AdminOverview'));
const ManageUsers = lazy(() => import('./Admin/ManageUsers'));
const CreateUserForm = lazy(() => import('./Admin/CreateUserForm'));
const AIAnalyze = lazy(() => import('./Admin/AIAnalyze'));

function CreateUserPage() {
  const navigate = useNavigate();
  return <CreateUserForm onSuccess={() => navigate('/admin/settings')} />;
}

export default function AdminRouter() {
  return (
    <Route path="/admin" element={<AdminDashboardLayout />}>
      <Route index element={<ManageUsers />} />
      <Route path="overview" element={<AdminOverview />} />
      <Route path="settings" element={<ManageUsers />} />
      <Route path="manage-users" element={<ManageUsers />} />
      <Route path="create-user" element={<CreateUserPage />} />
      <Route path="ai-analyze" element={<AIAnalyze />} />
    </Route>
  );
}
