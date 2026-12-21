import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import RoleGuard from './components/layout/RoleGuard';
import PageLoader from './components/ui/PageLoader';

const LandingPage = React.lazy(() => import('./pages/landing/LandingHomePage'));
const AboutPage = React.lazy(() => import('./pages/landing/AboutPage'));
const FeaturePage = React.lazy(() => import('./pages/landing/FeaturePage'));
const FeatureDetailPage = React.lazy(() => import('./pages/landing/FeatureDetailPage'));
const TestimonialPage = React.lazy(() => import('./pages/landing/TestimonialPage'));
const ContactPage = React.lazy(() => import('./pages/landing/ContactPage'));
const NotFoundPage = React.lazy(() => import('./pages/landing/NotFoundPage'));
const AdminPortalPage = React.lazy(() => import('./pages/admin/AdminPortalPage'));
const AdminPortalLayout = React.lazy(() => import('./components/layout/AdminPortalLayout'));
const LoginPage = React.lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = React.lazy(() => import('./pages/auth/RegisterPage'));
const ForgotPasswordPage = React.lazy(() => import('./pages/auth/ForgotPasswordPage'));
const HospitalOnboardingPage = React.lazy(() => import('./pages/onboarding/HospitalOnboardingPage'));
const DoctorOnboardingPage = React.lazy(() => import('./pages/onboarding/DoctorOnboardingPage'));
const HospitalDashboardPage = React.lazy(() => import('./pages/hospital/HospitalDashboardPage'));
const FrontDeskBookingsPage = React.lazy(() => import('./pages/hospital/FrontDeskBookingsPage'));
const HospitalPatientsPage = React.lazy(() => import('./pages/hospital/HospitalPatientsPage'));
const HospitalPatientDetailPage = React.lazy(() => import('./pages/hospital/HospitalPatientDetailPage'));
const AdmitPatientPage = React.lazy(() => import('./pages/hospital/AdmitPatientPage'));
const HospitalStaffPage = React.lazy(() => import('./pages/hospital/HospitalStaffPage'));
const HospitalCapacityPage = React.lazy(() => import('./pages/hospital/HospitalCapacityPage'));
const HospitalAmbulancePage = React.lazy(() => import('./pages/hospital/HospitalAmbulancePage'));
const HospitalItemsPage = React.lazy(() => import('./pages/hospital/HospitalItemsPage'));
const HospitalBillingPage = React.lazy(() => import('./pages/hospital/HospitalBillingPage'));
const HospitalSubadminsPage = React.lazy(() => import('./pages/hospital/HospitalSubadminsPage'));
const HospitalProfilePage = React.lazy(() => import('./pages/hospital/HospitalProfilePage'));
const LabDashboardPage = React.lazy(() => import('./pages/department/LabDashboardPage'));
const RadiologyDashboardPage = React.lazy(() => import('./pages/department/RadiologyDashboardPage'));
const PharmacyDashboardPage = React.lazy(() => import('./pages/department/PharmacyDashboardPage'));
const DepartmentProfilePage = React.lazy(() => import('./pages/department/DepartmentProfilePage'));
const DoctorDashboardPage = React.lazy(() => import('./pages/doctor/DoctorDashboardPage'));
const DoctorHistoryPage = React.lazy(() => import('./pages/doctor/DoctorHistoryPage'));
const DoctorSchedulePage = React.lazy(() => import('./pages/doctor/DoctorSchedulePage'));
const DoctorProfilePage = React.lazy(() => import('./pages/doctor/DoctorProfilePage'));
const WalletPage = React.lazy(() => import('./pages/shared/WalletPage'));
const AdminHospitalsPage = React.lazy(() => import('./pages/admin/AdminHospitalsPage'));
const AdminItemsPage = React.lazy(() => import('./pages/admin/AdminItemsPage'));

const LandingSpinner = (
  <div
    id="spinner"
    className="show bg-white position-fixed translate-middle w-100 vh-100 top-50 start-50 d-flex align-items-center justify-content-center"
    style={{ zIndex: 99999 }}
  >
    <div
      className="spinner-border text-success"
      style={{ width: '3rem', height: '3rem' }}
      role="status"
    >
      <span className="visually-hidden">Loading...</span>
    </div>
  </div>
);

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <React.Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<React.Suspense fallback={LandingSpinner}><LandingPage /></React.Suspense>} />
            <Route path="/about" element={<React.Suspense fallback={LandingSpinner}><AboutPage /></React.Suspense>} />
            <Route path="/feature" element={<React.Suspense fallback={LandingSpinner}><FeaturePage /></React.Suspense>} />
            <Route path="/feature/:slug" element={<React.Suspense fallback={LandingSpinner}><FeatureDetailPage /></React.Suspense>} />
            <Route path="/testimonial" element={<React.Suspense fallback={LandingSpinner}><TestimonialPage /></React.Suspense>} />
            <Route path="/contact" element={<React.Suspense fallback={LandingSpinner}><ContactPage /></React.Suspense>} />
            <Route path="/404" element={<React.Suspense fallback={LandingSpinner}><NotFoundPage /></React.Suspense>} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin/login" element={<Navigate to="/login" replace />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/onboarding/hospital" element={<HospitalOnboardingPage />} />
            <Route path="/onboarding/doctor" element={<DoctorOnboardingPage />} />

          <Route
            path="/admin"
            element={
              <RoleGuard allowedRole="admin">
                <AdminPortalLayout>
                  <AdminPortalPage />
                </AdminPortalLayout>
              </RoleGuard>
            }
          />

          {/* Hospital Admin Routes */}
          <Route
            path="/hospital"
            element={
              <RoleGuard allowedRole="provider">
                <HospitalDashboardPage />
              </RoleGuard>
            }
          />
          <Route
            path="/hospital/bookings"
            element={
              <RoleGuard allowedRole="provider">
                <FrontDeskBookingsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/hospital/patients"
            element={
              <RoleGuard allowedRole="provider">
                <HospitalPatientsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/hospital/billing"
            element={
              <RoleGuard allowedRole="provider">
                <HospitalBillingPage />
              </RoleGuard>
            }
          />
          <Route
            path="/hospital/subadmins"
            element={
              <RoleGuard allowedRole="provider">
                <HospitalSubadminsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/hospital/wallet"
            element={
              <RoleGuard allowedRole="provider">
                <WalletPage />
              </RoleGuard>
            }
          />
          <Route
            path="/department/lab"
            element={
              <RoleGuard allowedRole="department_staff" allowedDepartment="lab">
                <LabDashboardPage />
              </RoleGuard>
            }
          />
          <Route
            path="/department/radiology"
            element={
              <RoleGuard allowedRole="department_staff" allowedDepartment="radiology">
                <RadiologyDashboardPage />
              </RoleGuard>
            }
          />
          <Route
            path="/department/pharmacy"
            element={
              <RoleGuard allowedRole="department_staff" allowedDepartment="pharmacy">
                <PharmacyDashboardPage />
              </RoleGuard>
            }
          />
          <Route
            path="/department/profile"
            element={
              <RoleGuard allowedRole="department_staff">
                <DepartmentProfilePage />
              </RoleGuard>
            }
          />
          <Route
            path="/hospital/patients/:patientUserId"
            element={
              <RoleGuard allowedRole="provider">
                <HospitalPatientDetailPage />
              </RoleGuard>
            }
          />
          <Route
            path="/hospital/admit"
            element={
              <RoleGuard allowedRole="provider">
                <AdmitPatientPage />
              </RoleGuard>
            }
          />
          <Route
            path="/hospital/staff"
            element={
              <RoleGuard allowedRole="provider">
                <HospitalStaffPage />
              </RoleGuard>
            }
          />
          <Route
            path="/hospital/capacity"
            element={
              <RoleGuard allowedRole="provider">
                <HospitalCapacityPage />
              </RoleGuard>
            }
          />
          <Route
            path="/hospital/items"
            element={
              <RoleGuard allowedRole="provider">
                <HospitalItemsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/hospital/ambulance"
            element={
              <RoleGuard allowedRole="provider">
                <HospitalAmbulancePage />
              </RoleGuard>
            }
          />
          <Route
            path="/hospital/profile"
            element={
              <RoleGuard allowedRole="provider">
                <HospitalProfilePage />
              </RoleGuard>
            }
          />

          {/* Doctor Routes */}
          <Route
            path="/doctor"
            element={
              <RoleGuard allowedRole="doctor">
                <DoctorDashboardPage />
              </RoleGuard>
            }
          />
          <Route
            path="/doctor/history"
            element={
              <RoleGuard allowedRole="doctor">
                <DoctorHistoryPage />
              </RoleGuard>
            }
          />
          <Route
            path="/doctor/schedule"
            element={
              <RoleGuard allowedRole="doctor">
                <DoctorSchedulePage />
              </RoleGuard>
            }
          />
          <Route
            path="/doctor/profile"
            element={
              <RoleGuard allowedRole="doctor">
                <DoctorProfilePage />
              </RoleGuard>
            }
          />
          <Route
            path="/doctor/wallet"
            element={
              <RoleGuard allowedRole="doctor">
                <WalletPage />
              </RoleGuard>
            }
          />

          {/* Platform Admin Routes */}
          <Route
            path="/admin"
            element={
              <RoleGuard allowedRole="admin">
                <AdminHospitalsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/items"
            element={
              <RoleGuard allowedRole="admin">
                <AdminItemsPage />
              </RoleGuard>
            }
          />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </React.Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
