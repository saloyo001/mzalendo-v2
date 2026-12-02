import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Home from "../pages/Home.jsx";
import Collection from "../pages/Collection.jsx";
import ArtworkDetail from "../pages/ArtworkDetail.jsx";
import Artists from "../pages/Artists.jsx";
import ArtistProfile from "../pages/ArtistProfile.jsx";
import Discover from "../pages/Discover.jsx";
import LanguageCompanion from "../pages/LanguageCompanion.jsx";
import SignUp from "../pages/SignUp.jsx";
import Login from "../pages/Login.jsx";
import VerifyEmail from "../pages/VerifyEmail.jsx";
import { ForgotPassword, ResetPassword } from "../pages/PasswordPages.jsx";
import ArtistDashboard from "../pages/ArtistDashboard.jsx";
import CustomerDashboard from "../pages/CustomerDashboard.jsx";
import Contact from "../pages/Contact.jsx";
import Agreement from "../pages/Agreement.jsx";
import Settings from "../pages/Settings.jsx";
import { DashboardRedirect, ProtectedRoute } from "../components/ProtectedRoute.jsx";
import { SiteLayout } from "../components/SiteLayout.jsx";
import ThemeToggle from "../components/ThemeToggle.jsx";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: "auto" }); }, [pathname]);
  return null;
}

function NotFound() {
  return <SiteLayout><main className="page-container"><div className="empty-state"><h1>This page isn't in the gallery.</h1><p>Let's get you back to something worth discovering.</p><a href="/" className="button button-dark">Return to Mzalendo</a></div></main></SiteLayout>;
}

export default function App() {
  return <BrowserRouter><ScrollToTop/><ThemeToggle/><Routes>
    <Route path="/" element={<Home/>}/>
    <Route path="/collection" element={<Collection/>}/>
    <Route path="/artwork/:artworkId" element={<ArtworkDetail/>}/>
    <Route path="/artists" element={<Artists/>}/>
    <Route path="/artists/:artistId" element={<ArtistProfile/>}/>
    <Route path="/discover" element={<Discover/>}/>
    <Route path="/language" element={<LanguageCompanion/>}/>
    <Route path="/settings" element={<Settings/>}/>
    <Route path="/contact" element={<Contact/>}/>
    <Route path="/signup" element={<SignUp/>}/>
    <Route path="/signup/:role" element={<SignUp/>}/>
    <Route path="/login" element={<Login/>}/>
    <Route path="/verify-email" element={<VerifyEmail/>}/>
    <Route path="/forgot-password" element={<ForgotPassword/>}/>
    <Route path="/reset-password" element={<ResetPassword/>}/>
    <Route path="/dashboard" element={<DashboardRedirect/>}/>
    <Route path="/artist/dashboard" element={<ProtectedRoute role="artist"><ArtistDashboard/></ProtectedRoute>}/>
    <Route path="/customer/dashboard" element={<ProtectedRoute role="customer"><CustomerDashboard/></ProtectedRoute>}/>
    <Route path="/artisan-participation-agreement" element={<Agreement/>}/>
    <Route path="/seller" element={<Navigate to="/artist/dashboard" replace/>}/>
    <Route path="/seller.html" element={<Navigate to="/artist/dashboard" replace/>}/>
    <Route path="/customer" element={<Navigate to="/customer/dashboard" replace/>}/>
    <Route path="/customer.html" element={<Navigate to="/customer/dashboard" replace/>}/>
    <Route path="/login.html" element={<Navigate to="/login" replace/>}/>
    <Route path="/signup.html" element={<Navigate to="/signup" replace/>}/>
    <Route path="/artisan-participation-agreement.html" element={<Navigate to="/artisan-participation-agreement" replace/>}/>
    <Route path="*" element={<NotFound/>}/>
  </Routes></BrowserRouter>;
}
