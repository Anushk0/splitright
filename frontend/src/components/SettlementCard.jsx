import React, { useState } from 'react';
import { toast } from 'react-hot-toast';
import { markSettlementPaid } from '../services/api';
import ConfirmDialog from './ConfirmDialog';

const SettlementCard = ({ settlement, membersMap, onSettled }) => {
  const [loading, setLoading] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const fromName = membersMap[settlement.fromUser]?.name || 'Unknown';
  const toName = membersMap[settlement.toUser]?.name || 'Unknown';

  const handleSettle = async () => {
    setLoading(true);
    try {
      await markSettlementPaid(settlement.id);
      toast.success('Payment marked as paid! 🎉');
      if (onSettled) onSettled(settlement.id);
    } catch (err) {
      toast.error('Failed to mark payment');
    } finally {
      setLoading(false);
      setIsConfirmOpen(false);
    }
  };

  const isPaid = settlement.status !== 'PENDING';

  return (
    <>
      <div className={`card item-card flex justify-between items-center ${isPaid ? 'paid-settlement' : ''}`} style={isPaid ? { opacity: 0.7 } : {}}>
        <div>
          <div className="item-title">
            <strong>{fromName}</strong> owes <strong>{toName}</strong>
          </div>
          <div className={`item-amount mt-1 ${isPaid ? '' : 'text-danger'}`} style={{ fontWeight: 700 }}>
            ₹{Number(settlement.amount || 0).toFixed(2)}
          </div>
        </div>

        <div>
          {isPaid ? (
            <span className="btn btn-sm" style={{ backgroundColor: '#f1f1f1', color: 'var(--success)', border: 'none', cursor: 'default' }}>
              ✓ Paid
            </span>
          ) : (
            <button 
              className="btn btn-primary btn-sm" 
              onClick={() => setIsConfirmOpen(true)}
              disabled={loading}
            >
              {loading ? '...' : 'Mark as Paid'}
            </button>
          )}
        </div>
      </div>

      {!isPaid && (
        <ConfirmDialog 
          isOpen={isConfirmOpen}
          title="Confirm Payment"
          message={`Are you sure you want to mark ₹${Number(settlement.amount).toFixed(2)} from ${fromName} to ${toName} as fully paid?`}
          onConfirm={handleSettle}
          onCancel={() => setIsConfirmOpen(false)}
          confirmText="Yes, Confirm"
        />
      )}
    </>
  );
};

export default SettlementCard;
