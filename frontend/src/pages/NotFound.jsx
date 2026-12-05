import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div className="card empty-state" style={{ marginTop: 40 }}>
      <h1 style={{ fontSize: '2rem', marginBottom: 8 }}>404 — Page Not Found</h1>
      <p style={{ marginBottom: 20 }}>
        The requested analytics view does not exist.
      </p>
      <Link to="/" className="btn btn-primary">
        Return to Dashboard
      </Link>
    </div>
  );
};

export default NotFound;
