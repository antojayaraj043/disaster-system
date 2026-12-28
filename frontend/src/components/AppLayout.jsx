import Navbar from './Navbar';
import Sidebar from './Sidebar';
import OfflineBanner from './OfflineBanner';

function AppLayout({ children }) {
  return (
    <div className="app-shell">
      <div className="app-main">
        <OfflineBanner />
        <Navbar />
        <div style={{ display: 'flex', flex: 1 }}>
          <Sidebar />
          <main className="app-content">{children}</main>
        </div>
      </div>
    </div>
  );
}

export default AppLayout;
