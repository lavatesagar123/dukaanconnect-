import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  changeAdminPassword,
  fetchAdminAuditLogs,
  updateAdminSettings,
} from '../../api/admin';

function AdminSettingsPage() {
  const { admin, setAdmin } = useOutletContext();
  const [profile, setProfile] = useState({
    first_name: admin?.first_name || '',
    last_name: admin?.last_name || '',
    email: admin?.email || '',
  });
  const [pw, setPw] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [logs, setLogs] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    fetchAdminAuditLogs().then(setLogs).catch(() => {});
  }, []);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      const data = await updateAdminSettings(profile);
      setAdmin(data.admin);
      setMsg('Admin profile updated.');
    } catch {
      setError('Could not update profile.');
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPwMsg('');
    setPwError('');
    try {
      await changeAdminPassword(pw);
      setPw({ current_password: '', new_password: '', confirm_password: '' });
      setPwMsg('Password updated successfully.');
    } catch (err) {
      const d = err.response?.data;
      const first = d && typeof d === 'object' ? Object.values(d).flat()[0] : null;
      setPwError(first || 'Could not update password.');
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h2 className="adm-page-title">Admin Settings</h2>
          <p className="adm-page-sub">Manage Super Admin profile, password, and audit trail.</p>
        </div>
      </div>

      <form className="adm-card" onSubmit={handleSaveProfile}>
        <h3 className="adm-card-title">Profile</h3>
        {error && <div className="adm-alert">{error}</div>}
        {msg && <div className="adm-alert adm-alert-success">{msg}</div>}
        <div className="adm-form-grid" style={{ marginTop: 10 }}>
          <label className="adm-field">
            <span>First Name</span>
            <input
              type="text"
              className="adm-input"
              value={profile.first_name}
              onChange={(e) => setProfile((p) => ({ ...p, first_name: e.target.value }))}
            />
          </label>
          <label className="adm-field">
            <span>Last Name</span>
            <input
              type="text"
              className="adm-input"
              value={profile.last_name}
              onChange={(e) => setProfile((p) => ({ ...p, last_name: e.target.value }))}
            />
          </label>
          <label className="adm-field">
            <span>Email</span>
            <input
              type="email"
              className="adm-input"
              value={profile.email}
              onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
            />
          </label>
        </div>
        <div style={{ marginTop: 12 }}>
          <button type="submit" className="adm-btn adm-btn-primary">
            Save Profile
          </button>
        </div>
      </form>

      <form className="adm-card" onSubmit={handleChangePassword}>
        <h3 className="adm-card-title">Change Password</h3>
        {pwError && <div className="adm-alert">{pwError}</div>}
        {pwMsg && <div className="adm-alert adm-alert-success">{pwMsg}</div>}
        <div className="adm-form-grid" style={{ marginTop: 10 }}>
          <label className="adm-field">
            <span>Current Password</span>
            <input
              type="password"
              className="adm-input"
              required
              value={pw.current_password}
              onChange={(e) => setPw((p) => ({ ...p, current_password: e.target.value }))}
            />
          </label>
          <label className="adm-field">
            <span>New Password</span>
            <input
              type="password"
              className="adm-input"
              required
              value={pw.new_password}
              onChange={(e) => setPw((p) => ({ ...p, new_password: e.target.value }))}
            />
          </label>
          <label className="adm-field">
            <span>Confirm New Password</span>
            <input
              type="password"
              className="adm-input"
              required
              value={pw.confirm_password}
              onChange={(e) => setPw((p) => ({ ...p, confirm_password: e.target.value }))}
            />
          </label>
        </div>
        <div style={{ marginTop: 12 }}>
          <button type="submit" className="adm-btn adm-btn-primary">
            Update Password
          </button>
        </div>
      </form>

      <section className="adm-card">
        <h3 className="adm-card-title">Audit Logs</h3>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Admin</th>
                <th>Action</th>
                <th>Target</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4}>No audit logs recorded yet.</td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td>{log.admin_username}</td>
                    <td><strong>{log.action}</strong></td>
                    <td>{log.target_type}:{log.target_id}</td>
                    <td>{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export default AdminSettingsPage;
