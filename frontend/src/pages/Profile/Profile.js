import React, { useEffect, useState } from 'react';
import { getProfile, updateProfile } from '../../services/auth.js';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await getProfile();
        setProfile(res.data.user);
        setFormData({
          firstName: res.data.user.firstName || '',
          lastName: res.data.user.lastName || '',
          phone: res.data.user.phone || '',
          city: res.data.user.city || '',
          state: res.data.user.state || '',
          zipCode: res.data.user.zipCode || '',
        });
      } catch (err) {
        setError(err.response?.data?.message || err.message || 'Unable to load profile');
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await updateProfile(formData);
      setProfile(res.data.user);
      setMessage('Profile updated successfully');
      setEditing(false);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to update profile');
    }
  };

  if (loading) {
    return <div className="card max-w-3xl mx-auto">Loading profile...</div>;
  }

  return (
    <div className="card max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-semibold">Profile</h2>
          <p className="text-gray-500 dark:text-gray-400">Manage your account and travel preferences.</p>
        </div>
        <button onClick={() => setEditing(!editing)} className="text-blue-500">
          {editing ? 'Cancel' : 'Edit'}
        </button>
      </div>
      {profile ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              value={formData.firstName}
              onChange={(e) => handleChange('firstName', e.target.value)}
              placeholder="First name"
              disabled={!editing}
              className="w-full px-4 py-3 rounded border border-gray-200 bg-white dark:bg-gray-800"
              required
            />
            <input
              value={formData.lastName}
              onChange={(e) => handleChange('lastName', e.target.value)}
              placeholder="Last name"
              disabled={!editing}
              className="w-full px-4 py-3 rounded border border-gray-200 bg-white dark:bg-gray-800"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              value={profile.email}
              placeholder="Email"
              disabled
              className="w-full px-4 py-3 rounded border border-gray-200 bg-gray-100 dark:bg-gray-700"
            />
            <input
              value={formData.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="Phone"
              disabled={!editing}
              className="w-full px-4 py-3 rounded border border-gray-200 bg-white dark:bg-gray-800"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              value={formData.city}
              onChange={(e) => handleChange('city', e.target.value)}
              placeholder="City"
              disabled={!editing}
              className="w-full px-4 py-3 rounded border border-gray-200 bg-white dark:bg-gray-800"
            />
            <input
              value={formData.state}
              onChange={(e) => handleChange('state', e.target.value)}
              placeholder="State"
              disabled={!editing}
              className="w-full px-4 py-3 rounded border border-gray-200 bg-white dark:bg-gray-800"
            />
            <input
              value={formData.zipCode}
              onChange={(e) => handleChange('zipCode', e.target.value)}
              placeholder="Zip Code"
              disabled={!editing}
              className="w-full px-4 py-3 rounded border border-gray-200 bg-white dark:bg-gray-800"
            />
          </div>
          {editing && (
            <button type="submit" className="btn-gradient px-6 py-3 rounded-lg font-semibold">
              Save Profile
            </button>
          )}
        </form>
      ) : (
        <p>Profile not found.</p>
      )}
      {message && <div className="text-green-500 mt-3">{message}</div>}
      {error && <div className="text-red-500 mt-3">{error}</div>}
    </div>
  );
}
