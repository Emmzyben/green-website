import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import RoleGuard from './components/layout/RoleGuard';
import LandingPage from './pages/LandingPage';
import AdminPortalPage from './pages/admin/AdminPortalPage';
import AdminPortalLayout from './components/layout/AdminPortalLayout';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import HospitalOnboardingPage from './pages/onboarding/HospitalOnboardingPage';
import DoctorOnboardingPage from './pages/onboarding/DoctorOnboardingPage';

import HospitalDashboardPage from './pages/hospital/HospitalDashboardPage';
import FrontDeskBookingsPage from './pages/hospital/FrontDeskBookingsPage';
import HospitalPatientsPage from './pages/hospital/HospitalPatientsPage';
import HospitalPatientDetailPage from './pages/hospital/HospitalPatientDetailPage';
import AdmitPatientPage from './pages/hospital/AdmitPatientPage';
import HospitalStaffPage from './pages/hospital/HospitalStaffPage';
import HospitalCapacityPage from './pages/hospital/HospitalCapacityPage';
import HospitalAmbulancePage from './pages/hospital/HospitalAmbulancePage';
import HospitalItemsPage from './pages/hospital/HospitalItemsPage';
import HospitalBillingPage from './pages/hospital/HospitalBillingPage';
import HospitalSubadminsPage from './pages/hospital/HospitalSubadminsPage';
import HospitalProfilePage from './pages/hospital/HospitalProfilePage';
import LabDashboardPage from './pages/department/LabDashboardPage';
import RadiologyDashboardPage from './pages/department/RadiologyDashboardPage';
import PharmacyDashboardPage from './pages/department/PharmacyDashboardPage';
import DepartmentProfilePage from './pages/department/DepartmentProfilePage';

import DoctorDashboardPage from './pages/doctor/DoctorDashboardPage';
import DoctorHistoryPage from './pages/doctor/DoctorHistoryPage';
import DoctorSchedulePage from './pages/doctor/DoctorSchedulePage';
import DoctorProfilePage from './pages/doctor/DoctorProfilePage';
import WalletPage from './pages/shared/WalletPage';

import AdminHospitalsPage from './pages/admin/AdminHospitalsPage';
import AdminItemsPage from './pages/admin/AdminItemsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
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
      </BrowserRouter>
    </AuthProvider>
  );
}
