import { useCallback, useEffect, useState } from 'react';
import { Activity, CalendarDays, CarFront, Search, ShieldCheck, Users } from 'lucide-react';
import { api } from '../lib/api';

const rideStatuses = ['open', 'full', 'in_progress', 'completed', 'expired', 'cancelled'];
const requestStatuses = ['pending', 'accepted', 'declined', 'cancelled'];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [statsLoading, setStatsLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);
  const [statsError, setStatsError] = useState('');
  const [usersError, setUsersError] = useState('');
  const [userRetry, setUserRetry] = useState(0);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError('');
    try {
      setStats(await api('admin-stats'));
    } catch (error) {
      setStatsError(error.message);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setUsersLoading(true);
      setUsersError('');
      try {
        const result = await api(`admin-users?search=${encodeURIComponent(search.trim())}`);
        if (active) setUsers(result.users);
      } catch (error) {
        if (active) setUsersError(error.message);
      } finally {
        if (active) setUsersLoading(false);
      }
    }, search ? 250 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, userRetry]);

  // Scale each ride bar against the busiest status, while keeping the empty chart valid.
  const chartMax = Math.max(1, ...rideStatuses.map(status => stats?.ridesByStatus?.[status] || 0));

  return (
    <section className="admin-dashboard">
      <div className="page-heading">
        <div><span className="eyebrow">CampusRide overview</span><h1>Admin Dashboard</h1></div>
        <span className="admin-pill"><ShieldCheck size={17} /> Admin view</span>
      </div>

      {statsError && <div className="error-state admin-error" role="alert">{statsError}<button className="outline-btn" onClick={loadStats}>Try again</button></div>}
      {statsLoading && <div className="page-loader"><span className="spinner" /></div>}
      {!statsLoading && stats && <>
        <div className="impact-grid admin-stat-grid">
          <StatCard icon={<Users />} value={stats.totalUsers} label="Total users" color="violet" />
          <StatCard icon={<CalendarDays />} value={stats.newUsersToday} label="New users today" color="pink" />
          <StatCard icon={<CarFront />} value={stats.totalRides} label="Total rides" color="aqua" />
          <StatCard icon={<Activity />} value={stats.totalJoinRequests} label="Join requests" color="yellow" />
        </div>

        <div className="admin-analytics">
          <section className="admin-panel">
            <div className="admin-section-heading"><div><span className="eyebrow">Ride activity</span><h2>Rides by status</h2></div></div>
            <div className="status-chart" role="img" aria-label="Ride counts by status">
              {rideStatuses.map(status => {
                const count = stats.ridesByStatus?.[status] || 0;
                return <div className="chart-row" key={status}>
                  <span>{status.replace('_', ' ')}</span>
                  <div className="chart-track"><i className={`chart-bar ${status}`} style={{ width: `${count ? Math.max(5, count / chartMax * 100) : 0}%` }} /></div>
                  <b>{count}</b>
                </div>;
              })}
            </div>
          </section>
          <section className="admin-panel">
            <div className="admin-section-heading"><div><span className="eyebrow">Requests</span><h2>By status</h2></div></div>
            <div className="request-status-grid">
              {requestStatuses.map(status => <div key={status} className={`request-status ${status}`}><span>{status}</span><strong>{stats.requestsByStatus?.[status] || 0}</strong></div>)}
            </div>
          </section>
        </div>
      </>}

      <section className="admin-panel admin-users-panel">
        <div className="admin-section-heading">
          <div><span className="eyebrow">Community</span><h2>Users</h2></div>
          <label className="admin-search"><Search size={18} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name or email" aria-label="Search users by name or email" /></label>
        </div>
        {usersError && <div className="error-state" role="alert">{usersError}<button className="outline-btn" onClick={() => setUserRetry(value => value + 1)}>Try again</button></div>}
        {usersLoading ? <div className="page-loader"><span className="spinner" /></div> : usersError ? null : users.length ? (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Email</th><th>Year</th><th>Branch</th><th>Gender</th><th>Joined</th></tr></thead>
              <tbody>{users.map((user, index) => <tr key={`${user.email}-${index}`}>
                <td>{user.name || '—'}</td><td>{user.email}</td><td>{user.year || '—'}</td><td>{user.branch || '—'}</td><td>{user.gender || '—'}</td>
                <td>{user.joinedAt ? new Date(user.joinedAt).toLocaleDateString() : '—'}</td>
              </tr>)}</tbody>
            </table>
          </div>
        ) : <p className="admin-empty">{search ? 'No users match that search.' : 'No users to show yet.'}</p>}
      </section>
    </section>
  );
}

function StatCard({ icon, value, label, color }) {
  return <article className={`stat-card ${color}`}><div>{icon}</div><strong>{value}</strong><span>{label}</span></article>;
}

