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
import SignIn from "./pages/auth/SignIn.jsx";
import SignUp from "./pages/auth/SignUp.jsx";
import CheckEmail from "./pages/auth/CheckEmail.jsx";
import ConfirmEmail from "./pages/auth/ConfirmEmail.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import Profile from "./pages/auth/Profile.jsx";
import RequireAuth from "./auth/RequireAuth.jsx";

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
        <Route path="signin" element={<SignIn />} />
        <Route path="signup" element={<SignUp />} />
        <Route path="check-email" element={<CheckEmail />} />
        <Route path="confirm-email" element={<ConfirmEmail />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="profile" element={<RequireAuth><Profile /></RequireAuth>} />
        <Route path="careers" element={<ComingSoon />} />
        <Route path="gallery" element={<ComingSoon />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}