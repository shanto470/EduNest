import { useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import Catalog from './pages/Catalog.jsx';
import CourseDetails from './pages/CourseDetails.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Checkout from './pages/Checkout.jsx';
import MyPayments from './pages/MyPayments.jsx';
import StudentDashboard from './pages/StudentDashboard.jsx';
import LessonPlayer from './pages/LessonPlayer.jsx';
import QuizPage from './pages/QuizPage.jsx';
import Profile from './pages/Profile.jsx';
import InstructorDashboard from './pages/InstructorDashboard.jsx';
import CourseEditor from './pages/CourseEditor.jsx';
import EnrolledStudents from './pages/EnrolledStudents.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  const [waking, setWaking] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const on = (e) => setWaking(e.detail);
    window.addEventListener('server:waking', on);
    return () => window.removeEventListener('server:waking', on);
  }, []);
  // Smoothly return to the top whenever the page changes.
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [location.pathname]);

  const student = (el) => <ProtectedRoute roles={['student']}>{el}</ProtectedRoute>;
  const instructor = (el) => <ProtectedRoute roles={['instructor', 'admin']}>{el}</ProtectedRoute>;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      {waking && (
        <div className="animate-fade-in flex items-center justify-center gap-3 bg-amber-50 px-4 py-2.5 text-center text-sm font-medium text-amber-900" role="status">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-amber-300 border-t-amber-700" />
          Waking up the server, this can take up to a minute. Thanks for your patience!
        </div>
      )}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {/* Keyed by path so every page fades in smoothly on navigation. */}
        <div key={location.pathname} className="animate-fade-up">
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/courses" element={<Catalog />} />
            <Route path="/courses/:id" element={<CourseDetails />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/checkout/:paymentId" element={student(<Checkout />)} />
            <Route path="/payments" element={student(<MyPayments />)} />
            <Route path="/dashboard" element={student(<StudentDashboard />)} />
            <Route path="/learn/:courseId" element={<ProtectedRoute><LessonPlayer /></ProtectedRoute>} />
            <Route path="/learn/:courseId/lesson/:lessonId" element={<ProtectedRoute><LessonPlayer /></ProtectedRoute>} />
            <Route path="/learn/:courseId/quiz/:quizId" element={student(<QuizPage />)} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/instructor" element={instructor(<InstructorDashboard />)} />
            <Route path="/instructor/courses/new" element={instructor(<CourseEditor />)} />
            <Route path="/instructor/courses/:id/edit" element={instructor(<CourseEditor />)} />
            <Route path="/instructor/courses/:id/students" element={instructor(<EnrolledStudents />)} />
            <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </main>
      <Footer />
    </div>
  );
}
