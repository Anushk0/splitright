import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ExpenseCard from '../components/ExpenseCard';
import SettlementCard from '../components/SettlementCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { 
  getGroup, 
  addMember, 
  addExpense, 
  getGroupExpenses, 
  getGroupSettlements,
  getGroupSettlementHistory,
  getGroupMembers
} from '../services/api';

const GroupDetailPage = () => {
  const { groupId } = useParams();
  const [activeTab, setActiveTab] = useState('expenses');
  
  // Data States
  const [group, setGroup] = useState(null);
  const [membersMap, setMembersMap] = useState({});
  const [expenses, setExpenses] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [paidSettlements, setPaidSettlements] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Form States
  const [newMemberId, setNewMemberId] = useState('');
  const [memberError, setMemberError] = useState('');
  const [memberSuccess, setMemberSuccess] = useState('');
  
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expPaidBy, setExpPaidBy] = useState('');
  const [expSplitChecked, setExpSplitChecked] = useState({});
  
  const [expenseError, setExpenseError] = useState('');
  const [expenseLoading, setExpenseLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, [groupId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [groupRes, expRes, setRes, histRes, membersRes] = await Promise.all([
        getGroup(groupId),
        getGroupExpenses(groupId).catch(() => ({ data: [] })),
        getGroupSettlements(groupId).catch(() => ({ data: [] })),
        getGroupSettlementHistory(groupId).catch(() => ({ data: [] })),
        getGroupMembers(groupId).catch(() => ({ data: [] }))
      ]);

      const groupData = groupRes.data;
      groupData.members = membersRes.data; // Attach fetched members to group data
      setGroup(groupData);

      // Build map for easy name lookup
      const mMap = {};
      const initialSplits = {};
      
      if (groupData.members) {
        groupData.members.forEach(m => {
          mMap[m.id] = m;
          initialSplits[m.id] = true; // All checked default
        });
      }
      setMembersMap(mMap);
      setExpSplitChecked(initialSplits);
      
      // Auto-select first person as paidBy if not set
      if (!expPaidBy && groupData.members && groupData.members.length > 0) {
        setExpPaidBy(groupData.members[0].id);
      }

      setExpenses(expRes.data || []);
      setSettlements(setRes.data || []);
      setPaidSettlements(histRes.data || []);
      
      // Update local storage so dashboard knows about this group and its latest members
      const savedGroups = localStorage.getItem('splitright_groups');
      if (savedGroups) {
        let parsedGroups = JSON.parse(savedGroups);
        const index = parsedGroups.findIndex(g => g.id === parseInt(groupId));
        if (index >= 0) {
          parsedGroups[index] = groupData;
          localStorage.setItem('splitright_groups', JSON.stringify(parsedGroups));
        }
      }

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setMemberError('');
    setMemberSuccess('');
    
    if (!newMemberId) return;

    try {
      await addMember(groupId, newMemberId);
      setMemberSuccess('Member added successfully!');
      setNewMemberId('');
      loadData(); // reload group data
    } catch (err) {
      setMemberError('Failed to add member. Check ID.');
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    setExpenseError('');
    
    if (!expDesc || !expAmount || !expPaidBy) {
      setExpenseError('Please fill all fields');
      return;
    }

    const amountNum = parseFloat(expAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setExpenseError('Amount must be a valid number greater than 0');
      return;
    }

    const selectedMembers = Object.keys(expSplitChecked)
      .filter(id => expSplitChecked[id])
      .map(id => parseInt(id));

    if (selectedMembers.length === 0) {
      setExpenseError('Select at least one member to split with');
      return;
    }

    setExpenseLoading(true);
    try {
      await addExpense(
        parseInt(groupId), 
        parseInt(expPaidBy), 
        amountNum, 
        expDesc, 
        selectedMembers
      );
      
      // Reset form & reload data to recalculate settlements and fetch new expense string
      setExpDesc('');
      setExpAmount('');
      setShowExpenseForm(false);
      loadData();
    } catch (err) {
      console.error(err);
      setExpenseError('Failed to add expense');
    } finally {
      setExpenseLoading(false);
    }
  };

  if (loading && !group) return <><Navbar showBack /><LoadingSpinner /></>;
  if (!group) return <><Navbar showBack /><div className="container">Group not found</div></>;

  return (
    <>
      <Navbar showBack />
      <div className="container">
        <h2 className="mb-4">{group.name}</h2>
        
        <div className="tabs">
          <div 
            className={`tab ${activeTab === 'expenses' ? 'active' : ''}`} 
            onClick={() => setActiveTab('expenses')}
          >
            Expenses
          </div>
          <div 
            className={`tab ${activeTab === 'settlements' ? 'active' : ''}`} 
            onClick={() => setActiveTab('settlements')}
          >
            Settlements
          </div>
          <div 
            className={`tab ${activeTab === 'members' ? 'active' : ''}`} 
            onClick={() => setActiveTab('members')}
          >
            Members ({group.members ? group.members.length : 0})
          </div>
        </div>

        {/* EXPENSES TAB */}
        {activeTab === 'expenses' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3>Group Expenses</h3>
              <button 
                className="btn btn-primary"
                onClick={() => setShowExpenseForm(!showExpenseForm)}
              >
                {showExpenseForm ? 'Cancel' : 'Add Expense'}
              </button>
            </div>

            {showExpenseForm && (
              <div className="inline-form">
                <h3>Add a new expense</h3>
                {expenseError && <div className="text-danger mb-4">{expenseError}</div>}
                
                <form onSubmit={handleAddExpense}>
                  <div className="form-group">
                    <label>Description</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={expDesc}
                      onChange={e => setExpDesc(e.target.value)}
                      placeholder="e.g. Dinner"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Amount (₹)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      className="form-control" 
                      value={expAmount}
                      onChange={e => setExpAmount(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Paid By</label>
                    <select 
                      className="form-control"
                      value={expPaidBy}
                      onChange={e => setExpPaidBy(e.target.value)}
                    >
                      {group.members && group.members.map(m => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="form-group">
                    <label>Split among</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px' }}>
                      {group.members && group.members.map(m => (
                        <label key={m.id} style={{ display: 'flex', alignItems: 'center', fontWeight: 'normal' }}>
                          <input 
                            type="checkbox" 
                            checked={expSplitChecked[m.id] || false}
                            onChange={(e) => setExpSplitChecked({
                              ...expSplitChecked,
                              [m.id]: e.target.checked
                            })}
                            style={{ marginRight: '8px' }}
                          />
                          {m.name}
                        </label>
                      ))}
                    </div>
                  </div>
                  
                  <button type="submit" className="btn btn-primary" disabled={expenseLoading}>
                    {expenseLoading ? 'Saving...' : 'Submit Expense'}
                  </button>
                </form>
              </div>
            )}

            {expenses.length === 0 ? (
              <div className="card text-center" style={{ padding: '3rem' }}>
                <p className="text-muted">No expenses yet</p>
              </div>
            ) : (
              <div>
                {expenses.map(exp => (
                  <ExpenseCard key={exp.id} expense={exp} membersMap={membersMap} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* SETTLEMENTS TAB */}
        {activeTab === 'settlements' && (
          <div>
            <h3 className="mb-4">Who owes whom</h3>
            
            {settlements.length === 0 ? (
              <div className="card text-center" style={{ padding: '3rem' }}>
                <p style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                  All settled up! 🎉
                </p>
              </div>
            ) : (
              <div>
                {settlements.map(settlement => (
                  <SettlementCard 
                    key={settlement.id} 
                    settlement={settlement} 
                    membersMap={membersMap}
                    onSettled={() => loadData()}
                  />
                ))}
              </div>
            )}

            {/* SETTLEMENT HISTORY */}
            {paidSettlements.length > 0 && (
              <div style={{ marginTop: '2.5rem' }}>
                <h3 className="mb-4" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span>📋</span> Payment History
                </h3>
                <div>
                  {paidSettlements.map(settlement => (
                    <SettlementCard 
                      key={settlement.id} 
                      settlement={settlement} 
                      membersMap={membersMap}
                      onSettled={() => loadData()}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* MEMBERS TAB */}
        {activeTab === 'members' && (
          <div>
            <div className="inline-form mb-4">
              <h4>Add Member</h4>
              <form onSubmit={handleAddMember} className="flex gap-4 items-center mt-4">
                <input 
                  type="number" 
                  className="form-control" 
                  placeholder="Enter User ID"
                  value={newMemberId}
                  onChange={e => setNewMemberId(e.target.value)}
                  style={{ marginBottom: 0, flex: 1 }}
                />
                <button type="submit" className="btn btn-primary">Add</button>
              </form>
              {memberError && <p className="text-danger mt-2">{memberError}</p>}
              {memberSuccess && <p style={{ color: 'var(--primary)', marginTop: '8px' }}>{memberSuccess}</p>}
            </div>

            <div className="card">
              <h4 className="mb-4">Group Members</h4>
              <ul style={{ listStyle: 'none' }}>
                {group.members && group.members.map(m => (
                  <li key={m.id} className="flex items-center gap-4 mb-4" style={{ paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                    <div className="avatar">
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <strong>{m.name}</strong>
                      <p className="text-muted" style={{ fontSize: '0.85rem' }}>{m.email}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

      </div>
    </>
  );
};

export default GroupDetailPage;
