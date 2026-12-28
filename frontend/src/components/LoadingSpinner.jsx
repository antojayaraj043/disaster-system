import './LoadingSpinner.css';

function LoadingSpinner({ fullPage = false, message = 'Loading...' }) {
  return (
    <div className={`loading-spinner-container ${fullPage ? 'full-page' : ''}`}>
      <div className="loading-spinner" />
      {message && <p className="loading-message">{message}</p>}
    </div>
  );
}

export default LoadingSpinner;
