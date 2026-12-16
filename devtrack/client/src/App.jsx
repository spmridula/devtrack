import { Routes, Route, Link } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import EmptyState from './components/EmptyState.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Repositories from './pages/Repositories.jsx';
import PullRequests from './pages/PullRequests.jsx';
import Bookmarks from './pages/Bookmarks.jsx';

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/repositories" element={<Repositories />} />
          <Route path="/repositories/:id/pulls" element={<PullRequests />} />
          <Route path="/bookmarks" element={<Bookmarks />} />
          <Route
            path="*"
            element={
              <EmptyState
                title="Page not found"
                message="That address doesn't exist."
                action={<Link className="btn btn-primary" to="/">Go to dashboard</Link>}
              />
            }
          />
        </Routes>
      </main>
    </>
  );
}
