import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import GroupCard from '../components/GroupCard';
import { createGroup } from '../services/api';

const DashboardPage = () => {
  const [groups, setGroups] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const userStr = localStorage.getItem('splitright_user');
  const user = userStr ? JSON.parse(userStr) : { id: 1 };

  useEffect(() => {
    // Load groups from localStorage
    const savedGroups = localStorage.getItem('splitright_groups');
    if (savedGroups) {
      setGroups(JSON.parse(savedGroups));
    }
  }, []);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newGroupName) return;

    setLoading(true);
    setError('');

    try {
      const response = await createGroup(newGroupName, user.id || 1);
      const newGroup = response.data;
      
      const updatedGroups = [...groups, newGroup];
      setGroups(updatedGroups);
      localStorage.setItem('splitright_groups', JSON.stringify(updatedGroups));
      
      setNewGroupName('');
      setShowCreateForm(false);
    } catch (err) {
      console.error(err);
      setError('Failed to create group');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="container">
        <div className="flex justify-between items-center mb-4">
          <h2>My Groups</h2>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            {showCreateForm ? 'Cancel' : 'Create New Group'}
          </button>
        </div>

        {showCreateForm && (
          <div className="inline-form">
            <h3>Create a new group</h3>
            <form onSubmit={handleCreateGroup} className="flex items-center gap-4 mt-4">
              <input 
                type="text" 
                className="form-control" 
                placeholder="E.g., Goa Trip" 
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                style={{ flex: 1, marginBottom: 0 }}
              />
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Creating...' : 'Create'}
              </button>
            </form>
            {error && <p className="text-danger mt-4">{error}</p>}
          </div>
        )}

        {groups.length === 0 ? (
          <div className="card text-center" style={{ padding: '3rem' }}>
            <p className="text-muted" style={{ fontSize: '1.2rem' }}>No groups yet. Create your first group!</p>
          </div>
        ) : (
          <div className="grid">
            {groups.map(g => (
              <GroupCard key={g.id} group={g} />
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default DashboardPage;
