import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import About from "./pages/About.jsx";
import Services from "./pages/Services.jsx";
import News from "./pages/News.jsx";
import Contact from "./pages/Contact.jsx";
import ComingSoon from "./pages/ComingSoon.jsx";
import Projects from "./pages/Projects.jsx";
import NotFound from "./pages/NotFound.jsx";
import RequireAuth from "./auth/RequireAuth.jsx";

// Sign in and sign up
import SignIn from "./pages/auth/SignIn.jsx";
import SignUp from "./pages/auth/SignUp.jsx";
import VerifyOtp from "./pages/auth/VerifyOtp.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import ChangePassword from "./pages/auth/ChangePassword.jsx";

// Student area (tabs under /profile)
import ProfileLayout from "./pages/student/ProfileLayout.jsx";
import ProfileDetails from "./pages/student/ProfileDetails.jsx";
import Institutions from "./pages/student/Institutions.jsx";
import StudentPrograms from "./pages/student/Programs.jsx";
import StudentApplications from "./pages/student/Applications.jsx";
import ApplicationDetail from "./pages/student/ApplicationDetail.jsx";

// Admin area
import AdminLayout from "./pages/admin/AdminLayout.jsx";
import AdminDashboard from "./pages/admin/Dashboard.jsx";
import AdminPrograms from "./pages/admin/Programs.jsx";
import AdminApplications from "./pages/admin/Applications.jsx";
import ApplicationReview from "./pages/admin/ApplicationReview.jsx";
import Admins from "./pages/admin/Admins.jsx";

// Student dashboard (own layout with sidebar)
import PortalLayout from "./portal/PortalLayout.jsx";
import Dashboard from "./portal/Dashboard.jsx";
import MyProfile from "./portal/MyProfile.jsx";
import PortalPlaceholder from "./portal/PortalPlaceholder.jsx";

const STUDENT = ["user"];
const ADMINS = ["admin", "super_admin"];

// One line per page. Build a page, then swap its ComingSoon for the real one.
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="services" element={<Services />} />
        <Route path="news" element={<News />} />
        <Route path="contact" element={<Contact />} />
        <Route path="projects" element={<Projects />} />
        <Route path="careers" element={<ComingSoon />} />
        <Route path="gallery" element={<ComingSoon />} />

        <Route path="signin" element={<SignIn />} />
        <Route path="signup" element={<SignUp />} />
        <Route path="verify-otp" element={<VerifyOtp />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="change-password" element={<RequireAuth><ChangePassword /></RequireAuth>} />

        <Route path="profile" element={<RequireAuth roles={STUDENT}><ProfileLayout /></RequireAuth>}>
          <Route index element={<ProfileDetails />} />
          <Route path="institutions" element={<Institutions />} />
          <Route path="programs" element={<StudentPrograms />} />
          <Route path="applications" element={<StudentApplications />} />
          <Route path="applications/:id" element={<ApplicationDetail />} />
        </Route>

        <Route path="admin" element={<RequireAuth roles={ADMINS}><AdminLayout /></RequireAuth>}>
          <Route index element={<AdminDashboard />} />
          <Route path="programs" element={<AdminPrograms />} />
          <Route path="applications" element={<AdminApplications />} />
          <Route path="applications/:id" element={<ApplicationReview />} />
          <Route path="admins" element={<RequireAuth roles={["super_admin"]}><Admins /></RequireAuth>} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>

      {/* The student dashboard has its own layout (sidebar + top bar), so it sits outside <Layout />. */}
      <Route path="dashboard" element={<RequireAuth roles={STUDENT}><PortalLayout /></RequireAuth>}>
        <Route index element={<Dashboard />} />
        <Route path="application" element={<PortalPlaceholder title="My Application" />} />
        <Route path="documents" element={<PortalPlaceholder title="Documents" />} />
        <Route path="profile" element={<MyProfile />} />
      </Route>
    </Routes>
  );
}