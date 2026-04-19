import React from 'react';

const ExpenseCard = ({ expense, membersMap }) => {
  const paidByName = membersMap[expense.paidBy] ? membersMap[expense.paidBy].name : 'Unknown';

  return (
    <div className="card mb-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h4>{expense.description}</h4>
          <p className="text-muted" style={{ fontSize: '0.9rem' }}>
            Paid by: <strong>{paidByName}</strong>
          </p>
        </div>
        <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--primary)' }}>
          ₹{Number(expense.amount || 0).toFixed(2)}
        </div>
      </div>
      
      {expense.splits && expense.splits.length > 0 && (
        <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
          <p className="text-muted mb-2" style={{ fontSize: '0.85rem', textTransform: 'uppercase' }}>Splits</p>
          <ul style={{ listStyle: 'none' }}>
            {expense.splits.map(split => {
              const memberName = membersMap[split.userId] ? membersMap[split.userId].name : 'Unknown';
              return (
                <li key={split.id} className="flex justify-between" style={{ fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                  <span>{memberName} owes</span>
                  <span>₹{Number(split.shareAmount || 0).toFixed(2)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

export default ExpenseCard;
