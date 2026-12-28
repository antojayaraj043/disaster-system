import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiAlertTriangle, FiUser, FiMail, FiPhone, FiLock, FiShield } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { validateName, validateEmail, validatePhone, validatePassword } from '../utils/validation';
import './Register.css';

function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'citizen',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Layer-1: client business-rule validation (server re-validates too)
    const next = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      phone: validatePhone(form.phone),
      password: validatePassword(form.password),
      confirmPassword: form.password !== form.confirmPassword ? 'Passwords do not match' : '',
    };
    setErrors(next);
    const firstError = Object.values(next).find(Boolean);
    if (firstError) {
      toast.error(firstError);
      return;
    }

    setLoading(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        role: form.role,
      });
      toast.success(`Registered as ${form.role === 'citizen' ? 'End User' : form.role}! Your mobile ${form.phone} will get SMS updates.`);
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-illustration">
        <div className="auth-illustration-content">
          <FiAlertTriangle className="auth-hero-icon" />
          <h2>Join DisasterNet</h2>
          <p>Be part of the decentralized disaster response network</p>
          <div className="auth-features">
            <span>End Users report &amp; get SMS rescue updates</span>
            <span>Mediators triage &amp; dispatch crews</span>
            <span>Works offline on localhost — AI simulated</span>
          </div>
        </div>
      </div>

      <div className="auth-form-section">
        <div className="auth-form-container">
          <h1>Create Account</h1>
          <p className="auth-subtitle">Your name + mobile number power rescue SMS notifications</p>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="form-group">
              <label htmlFor="name">Full Name *</label>
              <div className="input-with-icon">
                <FiUser className="input-icon" />
                <input id="name" name="name" value={form.name} onChange={handleChange} placeholder="e.g. Priya Sharma" required />
              </div>
              {errors.name && <small className="field-error">{errors.name}</small>}
            </div>

            <div className="form-group">
              <label htmlFor="email">Email *</label>
              <div className="input-with-icon">
                <FiMail className="input-icon" />
                <input id="email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="you@example.com" required />
              </div>
              {errors.email && <small className="field-error">{errors.email}</small>}
            </div>

            <div className="form-group">
              <label htmlFor="phone">Mobile Number (for SMS rescue alerts) *</label>
              <div className="input-with-icon">
                <FiPhone className="input-icon" />
                <input id="phone" name="phone" type="tel" value={form.phone} onChange={handleChange} placeholder="e.g. 9876543210" required />
              </div>
              {errors.phone && <small className="field-error">{errors.phone}</small>}
              <small className="field-hint">Crew assignment updates are “SMSed” to this number (simulated, shown in Notifications).</small>
            </div>

            <div className="form-group">
              <label htmlFor="role">I am joining as</label>
              <div className="input-with-icon">
                <FiShield className="input-icon" />
                <select id="role" name="role" value={form.role} onChange={handleChange}>
                  <option value="citizen">End User (report emergencies)</option>
                  <option value="mediator">Mediator (triage &amp; dispatch crews)</option>
                  <option value="rescue">Rescue Team Member</option>
                  <option value="government">Government Observer</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">Password (letters + numbers, min 6) *</label>
              <div className="input-with-icon">
                <FiLock className="input-icon" />
                <input id="password" name="password" type="password" value={form.password} onChange={handleChange} required />
              </div>
              {errors.password && <small className="field-error">{errors.password}</small>}
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password *</label>
              <div className="input-with-icon">
                <FiLock className="input-icon" />
                <input id="confirmPassword" name="confirmPassword" type="password" value={form.confirmPassword} onChange={handleChange} required />
              </div>
              {errors.confirmPassword && <small className="field-error">{errors.confirmPassword}</small>}
            </div>

            <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
              {loading ? 'Creating Account...' : 'Register'}
            </button>
          </form>

          <div className="auth-links">
            <p>
              Already have an account? <Link to="/login">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
