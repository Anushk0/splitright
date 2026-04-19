import React from 'react';
import { useNavigate } from 'react-router-dom';

const GroupCard = ({ group }) => {
  const navigate = useNavigate();

  return (
    <div className="card">
      <h3>{group.name}</h3>
      <p className="text-muted mb-4">
        {group.members ? group.members.length : 0} Members
      </p>
      <button 
        className="btn btn-primary w-full" 
        style={{ width: '100%' }}
        onClick={() => navigate(`/groups/${group.id}`)}
      >
        View
      </button>
    </div>
  );
};

export default GroupCard;
