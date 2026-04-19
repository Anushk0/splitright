import React, { useState } from 'react';
import { markSettlementPaid } from '../services/api';

const SettlementCard = ({ settlement, membersMap, onSettled }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fromName = membersMap[settlement.fromUser] ? membersMap[settlement.fromUser].name : 'Unknown';
  const toName = membersMap[settlement.toUser] ? membersMap[settlement.toUser].name : 'Unknown';

  const handleSettle = async () => {
    setLoading(true);
    setError('');
    try {
      await markSettlementPaid(settlement.id);
      onSettled(settlement.id);
    } catch (err) {
      setError('Failed to mark as paid');
    } finally {
      setLoading(false);
    }
  };

  const isPaid = settlement.status !== 'PENDING';

  return (
    <div 
      className="card mb-4 flex justify-between items-center"
      style={isPaid ? { opacity: 0.7, borderLeft: '4px solid var(--primary)' } : {}}
    >
      <div>
        <p style={{ fontSize: '1.1rem' }}>
          <strong>{fromName}</strong> {isPaid ? 'paid' : 'owes'} <strong>{toName}</strong> 
          <span style={{ 
            color: isPaid ? 'var(--primary)' : 'var(--danger)', 
            fontWeight: 'bold', 
            marginLeft: '8px',
            textDecoration: isPaid ? 'line-through' : 'none'
          }}>
            ₹{Number(settlement.amount || 0).toFixed(2)}
          </span>
        </p>
        {error && <p className="text-danger">{error}</p>}
      </div>
      <div>
        {isPaid ? (
          <span style={{ 
            background: 'var(--primary)', 
            color: '#fff', 
            padding: '6px 16px', 
            borderRadius: '20px', 
            fontSize: '0.85rem', 
            fontWeight: '600' 
          }}>
            Paid ✓
          </span>
        ) : (
          <button 
            className="btn btn-primary" 
            onClick={handleSettle}
            disabled={loading}
          >
            {loading ? 'Processing...' : 'Mark as Paid'}
          </button>
        )}
      </div>
    </div>
  );
};

export default SettlementCard;
