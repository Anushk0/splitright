import React from 'react';
import { useNavigate } from 'react-router-dom';

const GroupCard = ({ group }) => {
  const navigate = useNavigate();

  return (
    <div className="card card-hover" onClick={() => navigate(`/groups/${group.id}`)}>
      <h3 className="item-title" style={{ marginBottom: '4px' }}>{group.name}</h3>
      <p className="text-muted" style={{ fontSize: '13px', marginBottom: '20px' }}>
        {group.members ? group.members.length : 0} members
      </p>
      <button 
        className="btn btn-ghost w-full" 
        onClick={(e) => {
          e.stopPropagation();
          navigate(`/groups/${group.id}`);
        }}
      >
        View Group
      </button>
    </div>
  );
};

export default GroupCard;
