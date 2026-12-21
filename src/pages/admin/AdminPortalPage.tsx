import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Activity,
  Ambulance,
  BedDouble,
  Building2,
  CalendarCheck,
  Check,
  Clock3,
  RefreshCw,
  Search,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import api, { API_URL } from '../../api/client';
import AdminItemsPage from './AdminItemsPage';
import AdminHospitalsPage from './AdminHospitalsPage';
import AdminSubadminsPage from './AdminSubadminsPage';
import AdminAmbulancePanel from '../../components/admin/AdminAmbulancePanel';
import AdminWalletPanel from '../../components/admin/AdminWalletPanel';
import { useAuth } from '../../context/AuthContext';
import { PageHeader, StatusBadge } from '../../components/ui/UiPrimitives';

type AdminView = 'overview' | 'applications' | 'hospitals' | 'items' | 'ambulances' | 'wallet' | 'directory' | 'users' | 'operations' | 'subadmins';
type AdminPermission = 'hospital_review' | 'ambulance_review' | 'account_status' | 'catalog_manage';
type ApplicationType = 'provider' | 'ambulance';
type ReviewStatus = 'pending' | 'approved' | 'rejected';
type DirectoryType = 'patient' | 'provider' | 'doctor' | 'ambulance';

interface Overview {
  total_users: number | string;
  active_users: number | string;
  suspended_users: number | string;
  patients: number | string;
  providers: number | string;
  doctors: number | string;
  ambulance_units: number | string;
  pending_facilities: number | string;
  pending_ambulances: number | string;
  bookings_today: number | string;
  active_admissions: number | string;
  active_dispatches: number | string;
}

interface ApplicationDocument {
  type: string;
  name: string;
  mimeType: string | null;
  uploadedAt: string;
  url: string;
}

interface Application {
  id: number;
  user_id: number;
  name: string | null;
  category: string | null;
  registration_number?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  account_email: string | null;
  city?: string | null;
  state?: string | null;
  address?: string | null;
  contact_name?: string | null;
  plate_number?: string | null;
  affiliated_hospital?: string | null;
  is_online?: number;
  review_status: ReviewStatus;
  created_at: string;
  documents: ApplicationDocument[];
}

interface PlatformUser {
  id: number;
  email: string | null;
  phone: string | null;
  role: string;
  status: string;
  created_at: string;
  display_name: string | null;
}

interface OperationRecord {
  id: number;
  [key: string]: string | number | null;
}

interface OperationPage {
  items: OperationRecord[];
  page: number;
  pages: number;
  total: number;
}

interface Operations {
  dispatches: OperationPage;
  bookings: OperationPage;
  admissions: OperationPage;
}

type OperationKind = keyof Operations;

interface DirectoryRecord {
  account_user_id: number;
  [key: string]: unknown;
}

interface DirectoryData {
  records: DirectoryRecord[];
  page: number;
  pages: number;
  total: number;
}

const API_ORIGIN = API_URL.replace(/\/api\/?$/, '');

function formatNumber(value: number | string | undefined) {
  return Number(value || 0).toLocaleString();
}

function formatDate(value: string | null | undefined) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}

function statusTone(status: string): 'green' | 'amber' | 'red' | 'slate' {
  if (['active', 'approved', 'completed', 'admitted'].includes(status)) return 'green';
  if (['pending', 'pending_acceptance', 'broadcasting', 'arriving', 'en_route', 'on_scene', 'patient_onboard'].includes(status)) return 'amber';
  if (['suspended', 'rejected', 'declined', 'cancelled'].includes(status)) return 'red';
  return 'slate';
}

function ErrorMessage({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
      {children}
    </div>
  );
}

function SuccessMessage({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
      {children}
    </div>
  );
}

export default function AdminPortalPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const viewParam = searchParams.get('view');
  const view: AdminView =
    viewParam === 'applications' ||
    viewParam === 'hospitals' ||
    viewParam === 'items' ||
    viewParam === 'ambulances' ||
    viewParam === 'wallet' ||
    viewParam === 'directory' ||
    viewParam === 'users' ||
    viewParam === 'operations' ||
    viewParam === 'subadmins'
      ? viewParam
      : 'overview';
  const directoryTypeParam = searchParams.get('type');
  const directoryType: DirectoryType =
    directoryTypeParam === 'provider' || directoryTypeParam === 'doctor' || directoryTypeParam === 'ambulance'
      ? directoryTypeParam
      : 'patient';
  const [overview, setOverview] = useState<Overview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState('');
  const [applicationType, setApplicationType] = useState<ApplicationType>('provider');
  const [applicationStatus, setApplicationStatus] = useState('pending');
  const [applications, setApplications] = useState<Application[]>([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [applicationsError, setApplicationsError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [directory, setDirectory] = useState<DirectoryData | null>(null);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [directoryError, setDirectoryError] = useState('');
  const [directorySearch, setDirectorySearch] = useState('');
  const [appliedDirectorySearch, setAppliedDirectorySearch] = useState('');
  const [directoryPage, setDirectoryPage] = useState(1);
  const [userRole, setUserRole] = useState('all');
  const [userStatus, setUserStatus] = useState('all');
  const [userPage, setUserPage] = useState(1);
  const [userPages, setUserPages] = useState(1);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [operations, setOperations] = useState<Operations | null>(null);
  const [operationsLoading, setOperationsLoading] = useState(false);
  const [operationsError, setOperationsError] = useState('');
  const [operationKind, setOperationKind] = useState<OperationKind>('dispatches');
  const [dispatchPage, setDispatchPage] = useState(1);
  const [bookingPage, setBookingPage] = useState(1);
  const [admissionPage, setAdmissionPage] = useState(1);
  const [operationSearch, setOperationSearch] = useState('');
  const [appliedOperationSearch, setAppliedOperationSearch] = useState('');
  const { user } = useAuth();
  const [permissions, setPermissions] = useState<AdminPermission[]>([]);
  const [permissionsLoading, setPermissionsLoading] = useState(true);
  const [permissionsError, setPermissionsError] = useState('');

  const hasPermission = (permission: AdminPermission) =>
    user?.role === 'admin' || permissions.includes(permission);

  const canAccessView = (candidate: AdminView) => {
    if (user?.role === 'admin') return true;
    if (candidate === 'applications') return hasPermission('hospital_review') || hasPermission('ambulance_review');
    if (candidate === 'hospitals') return hasPermission('hospital_review');
    if (candidate === 'items') return hasPermission('catalog_manage');
    if (candidate === 'ambulances') return hasPermission('ambulance_review');
    if (candidate === 'users') return hasPermission('account_status');
    return false;
  };

  useEffect(() => {
    let active = true;
    api.get('/admin/me/permissions')
      .then((response) => {
        if (!response.data?.success || !Array.isArray(response.data.data?.permissions)) {
          throw new Error(response.data?.message || 'Permissions could not be loaded.');
        }
        if (active) setPermissions(response.data.data.permissions);
      })
      .catch((error: any) => {
        if (active) setPermissionsError(error?.response?.data?.message || error?.message || 'Permissions could not be loaded.');
      })
      .finally(() => {
        if (active) setPermissionsLoading(false);
      });
    return () => { active = false; };
  }, []);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError('');
    try {
      const response = await api.get('/admin/overview');
      if (!response.data?.success || !response.data.data) {
        throw new Error(response.data?.message || 'The platform overview could not be loaded.');
      }
      setOverview(response.data.data);
    } catch (error: any) {
      setOverviewError(error?.response?.data?.message || error?.message || 'The platform overview could not be loaded.');
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const loadApplications = useCallback(async () => {
    setApplicationsLoading(true);
    setApplicationsError('');
    try {
      const response = await api.get('/admin/applications', {
        params: { type: applicationType, status: applicationStatus },
      });
      if (!response.data?.success || !Array.isArray(response.data.data)) {
        throw new Error(response.data?.message || 'Applications could not be loaded.');
      }
      setApplications(response.data.data);
    } catch (error: any) {
      setApplicationsError(error?.response?.data?.message || error?.message || 'Applications could not be loaded.');
    } finally {
      setApplicationsLoading(false);
    }
  }, [applicationType, applicationStatus]);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError('');
    try {
      const response = await api.get('/admin/users', {
        params: {
          search: appliedSearch || undefined,
          role: userRole,
          status: userStatus,
          page: userPage,
          limit: 50,
        },
      });
      if (!response.data?.success || !Array.isArray(response.data.data)) {
        throw new Error(response.data?.message || 'Accounts could not be loaded.');
      }
      setUsers(response.data.data);
      setUserPages(Math.max(1, Number(response.data.pagination?.pages || 1)));
    } catch (error: any) {
      setUsersError(error?.response?.data?.message || error?.message || 'Accounts could not be loaded.');
    } finally {
      setUsersLoading(false);
    }
  }, [appliedSearch, userRole, userStatus, userPage]);

  const loadDirectory = useCallback(async () => {
    setDirectoryLoading(true);
    setDirectoryError('');
    try {
      const response = await api.get('/admin/directory', {
        params: {
          type: directoryType,
          search: appliedDirectorySearch || undefined,
          page: directoryPage,
          limit: 25,
        },
      });
      if (!response.data?.success || !Array.isArray(response.data.data)) {
        throw new Error(response.data?.message || 'The directory could not be loaded.');
      }
      setDirectory({
        records: response.data.data,
        page: Number(response.data.pagination?.page || 1),
        pages: Math.max(1, Number(response.data.pagination?.pages || 1)),
        total: Number(response.data.pagination?.total || 0),
      });
    } catch (error: any) {
      setDirectoryError(error?.response?.data?.message || error?.message || 'The directory could not be loaded.');
    } finally {
      setDirectoryLoading(false);
    }
  }, [directoryType, appliedDirectorySearch, directoryPage]);

  const loadOperations = useCallback(async () => {
    setOperationsLoading(true);
    setOperationsError('');
    try {
      const response = await api.get('/admin/operations', {
        params: {
          search: appliedOperationSearch || undefined,
          dispatchPage,
          bookingPage,
          admissionPage,
          limit: 25,
        },
      });
      if (!response.data?.success || !response.data.data) {
        throw new Error(response.data?.message || 'Platform operations could not be loaded.');
      }
      setOperations(response.data.data);
    } catch (error: any) {
      setOperationsError(error?.response?.data?.message || error?.message || 'Platform operations could not be loaded.');
    } finally {
      setOperationsLoading(false);
    }
  }, [appliedOperationSearch, dispatchPage, bookingPage, admissionPage]);

  useEffect(() => {
    if (user?.role === 'admin') loadOverview();
  }, [loadOverview, user?.role]);

  useEffect(() => {
    if (user?.role !== 'subadmin' || permissionsLoading || canAccessView(view)) return;
    const firstView: AdminView | null =
      hasPermission('hospital_review') ? 'applications' :
      hasPermission('ambulance_review') ? 'applications' :
      hasPermission('catalog_manage') ? 'items' :
      hasPermission('account_status') ? 'users' : null;
    if (firstView) setSearchParams({ view: firstView });
  }, [permissionsLoading, permissions, view, user?.role, setSearchParams]);

  useEffect(() => {
    if (
      user?.role === 'subadmin' &&
      !permissionsLoading &&
      applicationType === 'provider' &&
      !hasPermission('hospital_review') &&
      hasPermission('ambulance_review')
    ) {
      setApplicationType('ambulance');
    }
  }, [applicationType, permissionsLoading, permissions, user?.role]);

  useEffect(() => {
    if (view === 'applications' && canAccessView('applications')) loadApplications();
  }, [view, loadApplications, permissions, user?.role]);

  useEffect(() => {
    if (view === 'users') loadUsers();
  }, [view, loadUsers]);

  useEffect(() => {
    if (view === 'directory') loadDirectory();
  }, [view, loadDirectory]);

  useEffect(() => {
    if (view === 'operations') loadOperations();
  }, [view, loadOperations]);

  const changeView = (
    nextView: AdminView,
    nextDirectoryType?: DirectoryType,
    nextOperationKind?: OperationKind
  ) => {
    const params: Record<string, string> = nextView === 'overview' ? {} : { view: nextView };
    if (nextView === 'directory') params.type = nextDirectoryType || directoryType;
    if (nextView === 'operations' && nextOperationKind) setOperationKind(nextOperationKind);
    setSearchParams(params);
    setActionMessage('');
    setActionError('');
  };

  const reviewApplication = async (application: Application, status: 'approved' | 'rejected') => {
    setActionMessage('');
    setActionError('');
    try {
      const response = await api.patch(`/admin/applications/${applicationType}/${application.id}`, { status });
      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Application status could not be updated.');
      }
      setActionMessage(`${application.name || 'Application'} ${status}.`);
      await Promise.all([loadApplications(), loadOverview()]);
    } catch (error: any) {
      setActionError(error?.response?.data?.message || error?.message || 'Application status could not be updated.');
    }
  };

  const updateUserStatus = async (account: PlatformUser) => {
    const nextStatus = account.status === 'suspended' ? 'active' : 'suspended';
    setActionMessage('');
    setActionError('');
    try {
      const response = await api.patch(`/admin/users/${account.id}/status`, { status: nextStatus });
      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Account status could not be updated.');
      }
      setActionMessage(`${account.display_name || account.email || `Account #${account.id}`} ${nextStatus}.`);
      await Promise.all([loadUsers(), loadOverview()]);
    } catch (error: any) {
      setActionError(error?.response?.data?.message || error?.message || 'Account status could not be updated.');
    }
  };

  const deleteUserAccount = async (account: PlatformUser) => {
    const label = account.display_name || account.email || account.phone || `Account #${account.id}`;
    if (!window.confirm(`Permanently delete ${label}? This action cannot be undone.`)) {
      return;
    }
    setActionMessage('');
    setActionError('');
    try {
      const response = await api.delete(`/admin/users/${account.id}`);
      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Account could not be deleted.');
      }
      setActionMessage(`${label} deleted.`);
      setSelectedUserIds((prev) => prev.filter((id) => id !== account.id));
      await Promise.all([loadUsers(), loadOverview()]);
    } catch (error: any) {
      setActionError(error?.response?.data?.message || error?.message || 'Account could not be deleted.');
    }
  };

  const deleteSelectedUsers = async () => {
    if (selectedUserIds.length === 0) return;
    if (!window.confirm(`Permanently delete ${selectedUserIds.length} selected account(s)? This action cannot be undone.`)) {
      return;
    }
    setActionMessage('');
    setActionError('');
    let deletedCount = 0;
    const errors: string[] = [];
    for (const id of selectedUserIds) {
      try {
        const response = await api.delete(`/admin/users/${id}`);
        if (response.data?.success) {
          deletedCount += 1;
        } else {
          errors.push(response.data?.message || `Failed to delete #${id}`);
        }
      } catch (error: any) {
        errors.push(error?.response?.data?.message || error?.message || `Failed to delete #${id}`);
      }
    }
    if (deletedCount > 0) {
      setActionMessage(`Deleted ${deletedCount} account(s).`);
    }
    if (errors.length > 0) {
      setActionError(errors[0]);
    }
    setSelectedUserIds([]);
    await Promise.all([loadUsers(), loadOverview()]);
  };

  const renderOverview = () => {
    const cards = [
      { label: 'Accounts', value: overview?.total_users, hint: `${formatNumber(overview?.active_users)} active`, icon: Users, tone: 'green', target: { view: 'users' } },
      { label: 'Patients', value: overview?.patients, hint: 'Registered patients', icon: Users, tone: 'sky', target: { view: 'directory', type: 'patient' } },
      { label: 'Healthcare facilities', value: overview?.providers, hint: `${formatNumber(overview?.pending_facilities)} awaiting review`, icon: Building2, tone: 'green', target: { view: 'directory', type: 'provider' } },
      { label: 'Doctors', value: overview?.doctors, hint: 'Registered practitioners', icon: Stethoscope, tone: 'sky', target: { view: 'directory', type: 'doctor' } },
      { label: 'Ambulance units', value: overview?.ambulance_units, hint: `${formatNumber(overview?.pending_ambulances)} awaiting review`, icon: Ambulance, tone: 'amber', target: { view: 'directory', type: 'ambulance' } },
      { label: 'Bookings today', value: overview?.bookings_today, hint: 'Scheduled appointments', icon: CalendarCheck, tone: 'sky', target: { view: 'operations', kind: 'bookings' } },
      { label: 'Active admissions', value: overview?.active_admissions, hint: 'Current inpatients', icon: BedDouble, tone: 'green', target: { view: 'operations', kind: 'admissions' } },
      { label: 'Live dispatches', value: overview?.active_dispatches, hint: 'Active emergency trips', icon: Activity, tone: 'red', target: { view: 'operations', kind: 'dispatches' } },
    ] as const;

    return (
      <>
        <PageHeader
          title="Platform overview"
          subtitle="A system-wide view of Green accounts, care activity, and emergency operations."
          action={
            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-4 w-4 ${overviewLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          }
        />
        <ErrorMessage>{overviewError}</ErrorMessage>
        {overviewLoading && !overview ? (
          <LoadingState label="Loading platform metrics..." />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map(({ label, value, hint, icon: Icon, tone, target }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  if (target.view === 'directory') changeView('directory', target.type);
                  else if (target.view === 'operations') changeView('operations', undefined, target.kind);
                  else changeView('users');
                }}
                className="rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-emerald-300 hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</span>
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    tone === 'red' ? 'bg-red-50 text-red-600' :
                    tone === 'amber' ? 'bg-amber-50 text-amber-600' :
                    tone === 'sky' ? 'bg-sky-50 text-sky-600' :
                    'bg-emerald-50 text-emerald-700'
                  }`}>
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                </div>
                <p className="mt-3 text-3xl font-extrabold text-slate-900">
                  {overview ? formatNumber(value) : '—'}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500">{hint}</p>
              </button>
            ))}
          </div>
        )}
        <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> Account health
            </div>
            <p className="mt-2 text-sm text-slate-600">
              {formatNumber(overview?.active_users)} active accounts · {formatNumber(overview?.suspended_users)} suspended
            </p>
            <button type="button" onClick={() => changeView('users')} className="mt-4 text-xs font-bold text-emerald-700 hover:text-emerald-900">
              Manage accounts →
            </button>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Clock3 className="h-4 w-4 text-amber-600" /> Reviews required
            </div>
            <p className="mt-2 text-sm text-slate-600">
              {formatNumber(Number(overview?.pending_facilities || 0) + Number(overview?.pending_ambulances || 0))} applications need review.
            </p>
            <button type="button" onClick={() => changeView('applications')} className="mt-4 text-xs font-bold text-emerald-700 hover:text-emerald-900">
              Open review queue →
            </button>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Activity className="h-4 w-4 text-sky-600" /> Service activity
            </div>
            <p className="mt-2 text-sm text-slate-600">
              {formatNumber(overview?.active_dispatches)} active dispatches and {formatNumber(overview?.active_admissions)} inpatients.
            </p>
            <button type="button" onClick={() => changeView('operations')} className="mt-4 text-xs font-bold text-emerald-700 hover:text-emerald-900">
              View operations →
            </button>
          </div>
        </section>
      </>
    );
  };

  const renderApplications = () => (
    <>
      <PageHeader
        title="Application review"
        subtitle="Review facility and ambulance registrations and their submitted verification documents."
        action={
          <button type="button" onClick={loadApplications} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
            <RefreshCw className={`h-4 w-4 ${applicationsLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        }
      />
      <SuccessMessage>{actionMessage}</SuccessMessage>
      <ErrorMessage>{actionError || applicationsError}</ErrorMessage>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {([
            ['provider', 'Facilities'],
            ['ambulance', 'Ambulance units'],
          ] as const).filter(([type]) =>
            user?.role === 'admin' ||
            (type === 'provider' && hasPermission('hospital_review')) ||
            (type === 'ambulance' && hasPermission('ambulance_review'))
          ).map(([type, label]) => (
            <button
              key={type}
              type="button"
              onClick={() => setApplicationType(type)}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold ${applicationType === type ? 'bg-emerald-50 text-emerald-800' : 'text-slate-500 hover:text-slate-800'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <select
          value={applicationStatus}
          onChange={(event) => setApplicationStatus(event.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700"
          aria-label="Filter by application status"
        >
          <option value="pending">Awaiting review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="all">All applications</option>
        </select>
      </div>
      {applicationsLoading ? (
        <LoadingState label="Loading applications..." />
      ) : applications.length === 0 ? (
        <EmptyPanel title="No applications found" description="There are no applications in this review filter." />
      ) : (
        <div className="space-y-4">
          {applications.map((application) => (
            <article key={`${applicationType}-${application.id}`} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold text-slate-900">{application.name || 'Unnamed application'}</h2>
                    <StatusBadge label={application.review_status} tone={statusTone(application.review_status)} />
                    {applicationType === 'ambulance' && (
                      <StatusBadge label={application.is_online ? 'Online' : 'Offline'} tone={application.is_online ? 'green' : 'slate'} />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {application.category || (applicationType === 'provider' ? 'Healthcare facility' : 'Ambulance unit')}
                    {application.registration_number ? ` · ${application.registration_number}` : ''}
                    {application.plate_number ? ` · ${application.plate_number}` : ''}
                  </p>
                  <div className="mt-3 grid gap-1.5 text-xs text-slate-600 sm:grid-cols-2">
                    <p><span className="font-bold text-slate-700">Account:</span> {application.account_email || `User #${application.user_id}`}</p>
                    {application.contact_name && <p><span className="font-bold text-slate-700">Contact:</span> {application.contact_name}</p>}
                    {application.contact_email && <p><span className="font-bold text-slate-700">Email:</span> {application.contact_email}</p>}
                    {application.contact_phone && <p><span className="font-bold text-slate-700">Phone:</span> {application.contact_phone}</p>}
                    {applicationType === 'provider' && <p><span className="font-bold text-slate-700">Location:</span> {[application.city, application.state].filter(Boolean).join(', ') || application.address || '—'}</p>}
                    {applicationType === 'ambulance' && <p><span className="font-bold text-slate-700">Affiliation:</span> {application.affiliated_hospital || 'Independent'}</p>}
                    <p><span className="font-bold text-slate-700">Submitted:</span> {formatDate(application.created_at)}</p>
                  </div>
                  <div className="mt-4">
                    <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-slate-500">Verification documents</p>
                    {application.documents.length ? (
                      <div className="flex flex-wrap gap-2">
                        {application.documents.map((document) => (
                          <a
                            key={`${document.type}-${document.url}`}
                            href={`${API_ORIGIN}${document.url}`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:border-emerald-300 hover:bg-emerald-50"
                          >
                            {document.name}
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">No documents uploaded.</p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => reviewApplication(application, 'approved')} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700">
                    <Check className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button type="button" onClick={() => reviewApplication(application, 'rejected')} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50">
                    <X className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );

  const renderDirectory = () => {
    const tabs: Array<{ type: DirectoryType; label: string }> = [
      { type: 'patient', label: 'Registered patients' },
      { type: 'provider', label: 'Healthcare facilities' },
      { type: 'doctor', label: 'Doctors' },
      { type: 'ambulance', label: 'Ambulance units' },
    ];
    const selectedLabel = tabs.find((tab) => tab.type === directoryType)?.label || 'Platform directory';

    return (
      <>
        <PageHeader
          title={selectedLabel}
          subtitle="Browse registered platform entities and expand a record to see its complete profile and relationships."
          action={
            <button type="button" onClick={loadDirectory} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
              <RefreshCw className={`h-4 w-4 ${directoryLoading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          }
        />
        <ErrorMessage>{directoryError}</ErrorMessage>
        <div className="mb-4 flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.type}
              type="button"
              onClick={() => {
                setDirectoryPage(1);
                setDirectory(null);
                setSearchParams({ view: 'directory', type: tab.type });
              }}
              aria-current={directoryType === tab.type ? 'page' : undefined}
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                directoryType === tab.type
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setDirectoryPage(1);
            setAppliedDirectorySearch(directorySearch.trim());
          }}
          className="mb-4 flex gap-2 rounded-2xl border border-slate-200 bg-white p-3"
        >
          <label className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={directorySearch}
              onChange={(event) => setDirectorySearch(event.target.value)}
              placeholder={`Search ${selectedLabel.toLowerCase()} by name, contact, or ID`}
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-emerald-400"
            />
          </label>
          <button type="submit" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700">
            <Search className="h-3.5 w-3.5" /> Search
          </button>
        </form>
        {directoryLoading && !directory ? (
          <LoadingState label={`Loading ${selectedLabel.toLowerCase()}...`} />
        ) : directory ? (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
              <h2 className="text-sm font-extrabold text-slate-900">{selectedLabel}</h2>
              <span className="text-xs text-slate-500">{formatNumber(directory.total)} records</span>
            </div>
            {directory.records.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">No matching records.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {directory.records.map((record) => (
                  <DirectoryRecordCard key={`${directoryType}-${record.account_user_id}`} type={directoryType} record={record} />
                ))}
              </div>
            )}
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
              <span className="text-xs text-slate-500">Page {directory.page} of {directory.pages}</span>
              <div className="flex gap-2">
                <button type="button" disabled={directory.page <= 1 || directoryLoading} onClick={() => setDirectoryPage((page) => page - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 disabled:opacity-40">Previous</button>
                <button type="button" disabled={directory.page >= directory.pages || directoryLoading} onClick={() => setDirectoryPage((page) => page + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 disabled:opacity-40">Next</button>
              </div>
            </div>
          </section>
        ) : null}
      </>
    );
  };

  const renderUsers = () => (
    <>
      <PageHeader
        title="Account management"
        subtitle="Search platform accounts, review access status, and suspend or restore active users."
        action={
          <button type="button" onClick={loadUsers} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
            <RefreshCw className={`h-4 w-4 ${usersLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        }
      />
      <SuccessMessage>{actionMessage}</SuccessMessage>
      <ErrorMessage>{actionError || usersError}</ErrorMessage>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setUserPage(1);
          setAppliedSearch(userSearch.trim());
        }}
        className="mb-4 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-3 sm:flex-row"
      >
        <label className="relative min-w-48 flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input value={userSearch} onChange={(event) => setUserSearch(event.target.value)} placeholder="Search name, email, phone or ID" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-emerald-400" />
        </label>
        <select value={userRole} onChange={(event) => { setUserRole(event.target.value); setUserPage(1); }} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700" aria-label="Filter by role">
          <option value="all">All roles</option>
          <option value="patient">Patients</option>
          <option value="provider">Facilities</option>
          <option value="doctor">Doctors</option>
          <option value="ambulance">Ambulance</option>
          {user?.role === 'admin' && <option value="admin">Administrators</option>}
        </select>
        <select value={userStatus} onChange={(event) => { setUserStatus(event.target.value); setUserPage(1); }} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700" aria-label="Filter by account status">
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="pending_otp">Pending verification</option>
          <option value="pending_activation">Pending activation</option>
        </select>
        <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700">
          <Search className="h-3.5 w-3.5" /> Search
        </button>
      </form>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {usersLoading ? <LoadingState label="Loading accounts..." /> : users.length === 0 ? (
          <EmptyPanel title="No accounts found" description="Try changing your search or filters." />
        ) : (
          <>
            {selectedUserIds.length > 0 && (
              <div className="flex items-center justify-between border-b border-red-100 bg-red-50/70 px-4 py-2.5 text-xs">
                <span className="font-bold text-red-800">{selectedUserIds.length} account(s) selected</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedUserIds([])}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={deleteSelectedUsers}
                    className="rounded-lg bg-red-600 px-3 py-1.5 font-bold text-white hover:bg-red-700"
                  >
                    Delete Selected
                  </button>
                </div>
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label="Select all deletable accounts"
                        checked={
                          users.filter((u) => u.id !== user?.id && u.role !== 'admin').length > 0 &&
                          users
                            .filter((u) => u.id !== user?.id && u.role !== 'admin')
                            .every((u) => selectedUserIds.includes(u.id))
                        }
                        onChange={(e) => {
                          const deletableIds = users
                            .filter((u) => u.id !== user?.id && u.role !== 'admin')
                            .map((u) => u.id);
                          setSelectedUserIds(e.target.checked ? deletableIds : []);
                        }}
                      />
                    </th>
                    <th className="px-4 py-3 font-extrabold">Account</th>
                    <th className="px-4 py-3 font-extrabold">Role</th>
                    <th className="px-4 py-3 font-extrabold">Status</th>
                    <th className="px-4 py-3 font-extrabold">Created</th>
                    <th className="px-4 py-3 text-right font-extrabold">Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((account) => {
                    const isCurrentAdmin = Number(user?.id) === account.id;
                    const canManage = account.status === 'active' || account.status === 'suspended';
                    return (
                      <tr key={account.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          {!isCurrentAdmin && account.role !== 'admin' && (
                            <input
                              type="checkbox"
                              aria-label={`Select ${account.display_name || account.email || account.id}`}
                              checked={selectedUserIds.includes(account.id)}
                              onChange={(e) => {
                                setSelectedUserIds((prev) =>
                                  e.target.checked
                                    ? [...prev, account.id]
                                    : prev.filter((id) => id !== account.id)
                                );
                              }}
                            />
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-slate-900">{account.display_name || account.email || account.phone || `Account #${account.id}`}</p>
                          <p className="mt-0.5 text-slate-500">{account.email || account.phone || `Account #${account.id}`}</p>
                        </td>
                        <td className="px-4 py-3.5 capitalize text-slate-600">{account.role}</td>
                        <td className="px-4 py-3.5"><StatusBadge label={account.status.replaceAll('_', ' ')} tone={statusTone(account.status)} /></td>
                        <td className="px-4 py-3.5 text-slate-500">{formatDate(account.created_at)}</td>
                        <td className="px-4 py-3.5 text-right">
                          {isCurrentAdmin ? (
                            <span className="text-slate-400">Current account</span>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              {canManage && (
                                <button type="button" onClick={() => updateUserStatus(account)} className={`rounded-lg border px-3 py-1.5 font-bold ${account.status === 'suspended' ? 'border-emerald-200 text-emerald-800 hover:bg-emerald-50' : 'border-red-200 text-red-700 hover:bg-red-50'}`}>
                                  {account.status === 'suspended' ? 'Restore' : 'Suspend'}
                                </button>
                              )}
                              {account.role !== 'admin' && (
                                <button type="button" onClick={() => deleteUserAccount(account)} className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 font-bold text-red-700 hover:bg-red-100">
                                  Delete
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
              <span className="text-xs text-slate-500">Page {userPage} of {userPages}</span>
              <div className="flex gap-2">
                <button type="button" disabled={userPage <= 1} onClick={() => setUserPage((page) => page - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 disabled:opacity-40">Previous</button>
                <button type="button" disabled={userPage >= userPages} onClick={() => setUserPage((page) => page + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 disabled:opacity-40">Next</button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );

  const renderOperations = () => (
    <>
      <PageHeader
        title="Platform operations"
        subtitle="Search all dispatches, bookings, and admissions. Expand any record to view its linked facility and full operational details."
        action={
          <button type="button" onClick={loadOperations} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
            <RefreshCw className={`h-4 w-4 ${operationsLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        }
      />
      <ErrorMessage>{operationsError}</ErrorMessage>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setDispatchPage(1);
          setBookingPage(1);
          setAdmissionPage(1);
          setAppliedOperationSearch(operationSearch.trim());
        }}
        className="mb-4 flex gap-2 rounded-2xl border border-slate-200 bg-white p-3"
      >
        <label className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={operationSearch}
            onChange={(event) => setOperationSearch(event.target.value)}
            placeholder="Search facility, patient, doctor, booking, or dispatch"
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-emerald-400"
          />
        </label>
        <button type="submit" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700">
          <Search className="h-3.5 w-3.5" /> Search
        </button>
      </form>
      {operationsLoading && !operations ? <LoadingState label="Loading operational data..." /> : operations ? (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            {([
              ['dispatches', 'Emergency dispatches', Ambulance],
              ['bookings', 'Bookings', CalendarCheck],
              ['admissions', 'Admissions', BedDouble],
            ] as const).map(([kind, label, Icon]) => (
              <button
                key={kind}
                type="button"
                onClick={() => setOperationKind(kind)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                  operationKind === kind
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px]">
                  {formatNumber(operations[kind].total)}
                </span>
              </button>
            ))}
          </div>
          <OperationsRecordList
            kind={operationKind}
            records={operations[operationKind]}
            loading={operationsLoading}
            onPageChange={(page) => {
              if (operationKind === 'dispatches') setDispatchPage(page);
              else if (operationKind === 'bookings') setBookingPage(page);
              else setAdmissionPage(page);
            }}
          />
        </>
      ) : null}
    </>
  );

  if (permissionsLoading) return <LoadingState label="Loading platform permissions..." />;
  if (permissionsError) return <ErrorMessage>{permissionsError}</ErrorMessage>;
  if (user?.role === 'subadmin' && !canAccessView(view)) {
    if (permissions.length === 0) {
      return <ErrorMessage>You do not have dashboard permissions. Contact a platform admin.</ErrorMessage>;
    }
    return <LoadingState label="Opening your permitted dashboard..." />;
  }

  return (
    <div>
      {view === 'overview' && renderOverview()}
      {view === 'applications' && renderApplications()}
      {view === 'hospitals' && <AdminHospitalsPage allowCatalogEditing={hasPermission('catalog_manage')} />}
      {view === 'items' && <AdminItemsPage />}
      {view === 'ambulances' && <AdminAmbulancePanel reviewOnly={user?.role === 'subadmin'} />}
      {view === 'wallet' && <AdminWalletPanel />}
      {view === 'directory' && renderDirectory()}
      {view === 'users' && renderUsers()}
      {view === 'operations' && renderOperations()}
      {view === 'subadmins' && <AdminSubadminsPage />}
    </div>
  );
}

function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex min-h-40 items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-sm font-medium text-slate-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
      {label}
    </div>
  );
}

function EmptyPanel({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
      <h3 className="text-sm font-bold text-slate-800">{title}</h3>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function DirectoryRecordCard({
  type,
  record,
}: {
  type: DirectoryType;
  record: DirectoryRecord;
}) {
  const [expanded, setExpanded] = useState(false);
  const nameFields: Record<DirectoryType, string> = {
    patient: 'full_name',
    provider: 'facility_name',
    doctor: 'full_name',
    ambulance: 'full_name',
  };
  const name =
    directoryString(record[nameFields[type]]) ||
    directoryString(record.account_email) ||
    `${type} account #${record.account_user_id}`;
  const accountStatus = directoryString(record.account_status);
  const reviewStatus = directoryString(record.review_status);
  const isOnline = record.is_online === true || Number(record.is_online) === 1;
  const contact = directoryString(record.account_email) || directoryString(record.account_phone);

  return (
    <article className="px-4 py-4 sm:px-5">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
        className="flex w-full flex-col gap-3 text-left sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold text-slate-900">{name}</p>
          <p className="mt-1 truncate text-xs text-slate-500">
            {contact || 'No contact information'} · Account #{record.account_user_id}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {accountStatus && <StatusBadge label={`Account ${accountStatus}`} tone={statusTone(accountStatus)} />}
          {reviewStatus && <StatusBadge label={`Review ${reviewStatus}`} tone={statusTone(reviewStatus)} />}
          {type === 'ambulance' && (
            <StatusBadge label={isOnline ? 'Online' : 'Offline'} tone={isOnline ? 'green' : 'slate'} />
          )}
          <span className="text-xs font-bold text-emerald-700">{expanded ? 'Hide details' : 'View details'}</span>
        </div>
      </button>
      {expanded && (
        <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(record).map(([key, value]) => (
            <div key={key} className="min-w-0">
              <dt className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
                {key.replaceAll('_', ' ')}
              </dt>
              <dd className="mt-1 break-words text-xs font-medium text-slate-700">
                <DirectoryFieldValue name={key} value={value} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}

function directoryString(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

function DirectoryFieldValue({ name, value }: { name: string; value: unknown }) {
  if (value === null || value === undefined || value === '') return <>—</>;
  if (!Array.isArray(value)) {
    if (typeof value === 'object') return <>{JSON.stringify(value)}</>;
    return <>{String(value)}</>;
  }
  if (value.length === 0) return <>—</>;

  if (name === 'documents') {
    return (
      <span className="flex flex-wrap gap-2">
        {value.map((document, index) => {
          if (!document || typeof document !== 'object') return null;
          const item = document as Record<string, unknown>;
          const url = directoryString(item.url);
          if (!url) return null;
          return (
            <a key={`${url}-${index}`} href={`${API_ORIGIN}${url}`} target="_blank" rel="noreferrer" className="font-semibold text-emerald-700 underline">
              {directoryString(item.name) || directoryString(item.type) || 'Open document'}
            </a>
          );
        })}
      </span>
    );
  }

  if (name === 'staff') {
    return (
      <span className="block space-y-2">
        {value.map((member, index) => {
          if (!member || typeof member !== 'object') return null;
          const item = member as Record<string, unknown>;
          return (
            <span key={`${directoryString(item.staff_record_id)}-${index}`} className="block rounded-lg bg-slate-50 p-2">
              {[
                ['Doctor', item.full_name],
                ['Specialty', item.specialty],
                ['Department', item.department],
                ['License', item.license_number],
                ['Contact', item.email || item.phone],
                ['Shift', item.shift_status],
                ['Affiliation', item.affiliation_status],
                ['Assignment', item.current_assignment],
              ].filter(([, field]) => field !== null && field !== undefined && field !== '')
                .map(([label, field]) => (
                  <span key={String(label)} className="mr-3 inline-block">
                    <strong>{String(label)}:</strong> {String(field)}
                  </span>
                ))}
            </span>
          );
        })}
      </span>
    );
  }

  if (name === 'affiliations') {
    return (
      <span className="block space-y-2">
        {value.map((affiliation, index) => {
          if (!affiliation || typeof affiliation !== 'object') return null;
          const item = affiliation as Record<string, unknown>;
          return (
            <span key={`${directoryString(item.affiliation_id)}-${index}`} className="block rounded-lg bg-slate-50 p-2">
              {[
                ['Hospital', item.facility_name],
                ['Specialty', item.specialty],
                ['Department', item.department],
                ['Affiliation', item.affiliation_status],
                ['Shift', item.shift_status],
                ['Contact', item.email || item.phone],
              ].filter(([, field]) => field !== null && field !== undefined && field !== '')
                .map(([label, field]) => (
                  <span key={String(label)} className="mr-3 inline-block">
                    <strong>{String(label)}:</strong> {String(field)}
                  </span>
                ))}
            </span>
          );
        })}
      </span>
    );
  }

  if (name === 'facilities') {
    return (
      <span className="block space-y-2">
        {value.map((facility, index) => {
          if (!facility || typeof facility !== 'object') return null;
          const item = facility as Record<string, unknown>;
          return (
            <span key={`${directoryString(item.provider_user_id)}-${index}`} className="block rounded-lg bg-slate-50 p-2">
              {[
                ['Hospital', item.facility_name],
                ['Type', item.facility_type],
                ['City', item.city],
                ['State', item.state],
                ['Address', item.address],
                ['Contact', item.facility_phone || item.facility_email],
                ['Link status', item.link_status],
                ['Linked', item.linked_at],
              ].filter(([, field]) => field !== null && field !== undefined && field !== '')
                .map(([label, field]) => (
                  <span key={String(label)} className="mr-3 inline-block">
                    <strong>{String(label)}:</strong> {String(field)}
                  </span>
                ))}
            </span>
          );
        })}
      </span>
    );
  }

  return (
    <span className="flex flex-wrap gap-2">
      {value.map((item, index) => {
        if (typeof item !== 'string') {
          return <span key={index}>{JSON.stringify(item)}</span>;
        }
        if (item.startsWith('/uploads/') || item.startsWith('https://') || item.startsWith('http://')) {
          const href = item.startsWith('/uploads/') ? `${API_ORIGIN}${item}` : item;
          return <a key={`${item}-${index}`} href={href} target="_blank" rel="noreferrer" className="font-semibold text-emerald-700 underline">{item}</a>;
        }
        return <span key={`${item}-${index}`}>{item}</span>;
      })}
    </span>
  );
}

function OperationsRecordList({
  kind,
  records,
  loading,
  onPageChange,
}: {
  kind: OperationKind;
  records: OperationPage;
  loading: boolean;
  onPageChange: (page: number) => void;
}) {
  const titles: Record<OperationKind, string> = {
    dispatches: 'Emergency dispatches',
    bookings: 'Bookings',
    admissions: 'Admissions',
  };
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
        <h2 className="text-sm font-extrabold text-slate-900">{titles[kind]}</h2>
        <span className="text-xs text-slate-500">{formatNumber(records.total)} records</span>
      </div>
      {records.items.length === 0 ? (
        <p className="p-5 text-xs text-slate-500">No matching records.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {records.items.map((record) => (
            <OperationRecordCard key={`${kind}-${record.id}`} kind={kind} record={record} />
          ))}
        </div>
      )}
      <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
        <span className="text-xs text-slate-500">
          Page {records.page} of {records.pages}{loading ? ' · Updating...' : ''}
        </span>
        <div className="flex gap-2">
          <button type="button" disabled={records.page <= 1 || loading} onClick={() => onPageChange(records.page - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 disabled:opacity-40">Previous</button>
          <button type="button" disabled={records.page >= records.pages || loading} onClick={() => onPageChange(records.page + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 disabled:opacity-40">Next</button>
        </div>
      </div>
    </section>
  );
}

function OperationRecordCard({
  kind,
  record,
}: {
  kind: OperationKind;
  record: OperationRecord;
}) {
  const [expanded, setExpanded] = useState(false);
  const titleField: Record<OperationKind, string> = {
    dispatches: 'dispatch_code',
    bookings: 'booking_number',
    admissions: 'admission_number',
  };
  const title = record[titleField[kind]] || record.emergency_type || `Record #${record.id}`;
  const patient = record.patient_profile_name || record.patient_name || record.guest_name;
  const facility = record.origin_facility_name || record.hospital_name || record.destination_name;
  const date = record.created_at || record.admitted_at;
  const status = typeof record.status === 'string' ? record.status : '';

  return (
    <article className="px-4 py-4 sm:px-5">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
        className="flex w-full flex-col gap-3 text-left sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold text-slate-900">{String(title)}</p>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
            <span>{patient ? `Patient: ${patient}` : `Record #${record.id}`}</span>
            {facility && <span>Facility: {facility}</span>}
            {date && <span>{formatDate(String(date))}</span>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {status && <StatusBadge label={status.replaceAll('_', ' ')} tone={statusTone(status)} />}
          <span className="text-xs font-bold text-emerald-700">{expanded ? 'Hide details' : 'Full details'}</span>
        </div>
      </button>
      {expanded && (
        <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(record).map(([key, value]) => (
            <div key={key} className="min-w-0">
              <dt className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
                {key.replaceAll('_', ' ')}
              </dt>
              <dd className="mt-1 break-words text-xs font-medium text-slate-700">
                {value === null || value === '' ? '—' : String(value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}
