import React, { useState } from 'react';
import { toast } from 'react-hot-toast';
import { deleteExpense } from '../services/api';
import ConfirmDialog from './ConfirmDialog';

const ExpenseCard = ({ expense, membersMap, onDelete }) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  
  const currentUserId = parseInt(localStorage.getItem('splitright_user') ? JSON.parse(localStorage.getItem('splitright_user')).id : '0');
  const paidByName = membersMap[expense.paidBy]?.name || 'Unknown';
  
  const canDelete = expense.paidBy === currentUserId;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteExpense(expense.id);
      toast.success('Expense deleted successfully');
      if (onDelete) onDelete();
    } catch (err) {
      toast.error('Failed to delete expense');
    } finally {
      setIsDeleting(false);
      setShowConfirm(false);
    }
  };

  return (
    <>
      <div className="card item-card card-hover">
        {canDelete && (
          <button 
            className="delete-btn" 
            onClick={(e) => {
              e.stopPropagation();
              setShowConfirm(true);
            }}
            title="Delete Expense"
          >
            🗑
          </button>
        )}

        <div className="item-header">
          <div>
            <div className="item-title">{expense.description}</div>
            <div className="item-subtitle">Paid by <strong>{paidByName}</strong></div>
          </div>
          <div className="item-amount text-success">
            ₹{Number(expense.amount || 0).toFixed(2)}
          </div>
        </div>
        
        {expense.splits && expense.splits.length > 0 && (
          <div className="splits-section">
            <p className="item-subtitle" style={{ textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.5px' }}>Member Splits</p>
            <div className="splits-list">
              {expense.splits.map(split => {
                const memberName = membersMap[split.userId]?.name || 'Unknown';
                return (
                  <div key={split.id} className="split-row">
                    <span>{memberName} owes</span>
                    <strong>₹{Number(split.shareAmount || 0).toFixed(2)}</strong>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog 
        isOpen={showConfirm}
        title="Confirm Deletion"
        message={`Delete '${expense.description}' expense of ₹${Number(expense.amount).toFixed(2)}? This will recalculate all settlements.`}
        confirmText={isDeleting ? "Deleting..." : "Yes, Delete"}
        onConfirm={handleDelete}
        onCancel={() => setShowConfirm(false)}
      />
    </>
  );
};

export default ExpenseCard;
