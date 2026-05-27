import React, { useState } from 'react';
import { useAuthStore } from '../../store';
import { useNavigate } from 'react-router-dom';

export default function Register() {
  const { registerUser } = useAuthStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const [firstName, ...rest] = name.trim().split(' ');
    const lastName = rest.join(' ');

    try {
      await registerUser(firstName || '', lastName, email, password, phone);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to register');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto card">
      <h2 className="text-2xl font-semibold mb-4">Create your account</h2>
      {error && <div className="text-red-500 mb-3">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
          className="w-full px-4 py-3 rounded border border-gray-200 bg-gray-50 dark:bg-gray-700"
          required
        />
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          placeholder="Email"
          className="w-full px-4 py-3 rounded border border-gray-200 bg-gray-50 dark:bg-gray-700"
          required
        />
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone number"
          className="w-full px-4 py-3 rounded border border-gray-200 bg-gray-50 dark:bg-gray-700"
          required
        />
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          placeholder="Password"
          className="w-full px-4 py-3 rounded border border-gray-200 bg-gray-50 dark:bg-gray-700"
          required
        />
        <button
          type="submit"
          className="w-full btn-gradient px-4 py-3 rounded font-semibold"
          disabled={loading}
        >
          {loading ? 'Creating account...' : 'Register'}
        </button>
      </form>
    </div>
  );
}
