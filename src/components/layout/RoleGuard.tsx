import React from 'react';
import { Navigate } from 'react-router-dom';
import { Smartphone, LogOut } from 'lucide-react';
import { useAuth, PortalRole } from '../../context/AuthContext';
import PortalLayout from './PortalLayout';

const DEPARTMENT_ROUTES: Record<string, string> = {
  lab: '/department/lab',
  radiology: '/department/radiology',
  pharmacy: '/department/pharmacy',
};

export default function RoleGuard({
  allowedRole,
  allowedDepartment,
  children,
}: {
  allowedRole: PortalRole;
  allowedDepartment?: string;
  children: React.ReactNode;
}) {
  const { user, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
          <p className="text-sm font-medium text-slate-500">Loading Green Portal...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Block Patient and Ambulance roles on the web portal
  if (!['doctor', 'provider', 'admin', 'subadmin', 'department_staff'].includes(user.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#00A86B]">
            <Smartphone className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">Mobile App Required</h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            The Green web portal is for <strong>Doctors</strong>,{' '}
            <strong>Hospital Administrators</strong>, and <strong>Department Staff</strong>.
            Please sign in on the Green mobile app to access your {user.role} account.
          </p>
          <button
            onClick={logout}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign out &amp; switch account
          </button>
        </div>
      </div>
    );
  }

  if (user.role === 'department_staff') {
    const departmentRoute = DEPARTMENT_ROUTES[user.department || ''];
    if (!departmentRoute) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-6">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h1 className="text-xl font-extrabold text-slate-900">Department Dashboard Unavailable</h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              There is no web dashboard configured for your department yet. Please contact your hospital administrator.
            </p>
            <button
              onClick={logout}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#008F5B] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      );
    }

    if (allowedRole !== 'department_staff' || (allowedDepartment && user.department !== allowedDepartment)) {
      return <Navigate to={departmentRoute} replace />;
    }

    return <>{children}</>;
  }

  if (allowedRole === 'admin' && !['admin', 'subadmin'].includes(user.role)) {
    return <Navigate to={user.role === 'provider' ? '/hospital' : '/doctor'} replace />;
  }
  if (['admin', 'subadmin'].includes(user.role) && allowedRole !== 'admin') {
    return <Navigate to="/admin" replace />;
  }

  if (user.role !== allowedRole && !(allowedRole === 'admin' && user.role === 'subadmin')) {
    const fallback =
      user.role === 'admin' ? '/admin' : user.role === 'provider' ? '/hospital' : '/doctor';
    return <Navigate to={fallback} replace />;
  }

  return allowedRole === 'admin' ? <>{children}</> : <PortalLayout>{children}</PortalLayout>;
}
