import { Navigate } from 'react-router';

/** Unknown routes fall back to the dashboard home. */
export function NotFoundPage(): React.JSX.Element {
  return <Navigate to="/" replace />;
}
