import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import { AuthProvider } from './features/auth/context/AuthContext.jsx';
import LoginPage from './features/auth/pages/LoginPage.jsx';
import RegisterPage from './features/auth/pages/RegisterPage.jsx';
import ManageClubsPage from './features/club-requests/pages/ManageClubsPage.jsx';
import SubmitClubPage from './features/club-requests/pages/SubmitClubPage.jsx';
import EventsPage from './features/events/pages/EventsPage.jsx';
import EventRequestPage from './features/forms/pages/EventRequestPage.jsx';
import FormsPage from './features/forms/pages/FormsPage.jsx';
import FundingRequestPage from './features/forms/pages/FundingRequestPage.jsx';
import { FavoritesProvider } from './features/organizations/context/FavoritesContext.jsx';
import OrganizationsPage from './features/organizations/pages/OrganizationsPage.jsx';
import SavedOrgsPage from './features/organizations/pages/SavedOrgsPage.jsx';
import ProfilePage from './features/profile/pages/ProfilePage.jsx';
import { QuizProvider } from './features/quiz/context/QuizContext.jsx';
import QuizPage from './features/quiz/pages/QuizPage.jsx';
import ResultsPage from './features/quiz/pages/ResultsPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <QuizProvider>
        <FavoritesProvider>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />

            {/* Everything below needs a signed-in student. */}
            <Route element={<RequireAuth />}>
              <Route element={<AppLayout />}>
                <Route index element={<OrganizationsPage />} />
                <Route path="events" element={<EventsPage />} />
                <Route path="saved" element={<SavedOrgsPage />} />
                <Route path="quiz" element={<Navigate to="/quiz/1" replace />} />
                <Route path="quiz/:step" element={<QuizPage />} />
                <Route path="results" element={<ResultsPage />} />
                <Route path="forms" element={<FormsPage />} />
                <Route path="forms/event-request" element={<EventRequestPage />} />
                <Route path="forms/funding-request" element={<FundingRequestPage />} />
                <Route path="start-a-club" element={<SubmitClubPage />} />
                <Route path="manage-clubs" element={<ManageClubsPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Route>
          </Routes>
        </FavoritesProvider>
      </QuizProvider>
    </AuthProvider>
  );
}
