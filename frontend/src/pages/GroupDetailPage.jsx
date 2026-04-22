import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import Navbar from '../components/Navbar';
import ExpenseCard from '../components/ExpenseCard';
import SettlementCard from '../components/SettlementCard';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { useWebSocket } from '../hooks/useWebSocket';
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
  const currentUserId = parseInt(localStorage.getItem('splitright_user') ? JSON.parse(localStorage.getItem('splitright_user')).id : '0');
  
  const [activeTab, setActiveTab] = useState('expenses');
  const [settlementView, setSettlementView] = useState('simplified');
  
  // Data States
  const [group, setGroup] = useState(null);
  const [membersMap, setMembersMap] = useState({});
  const [expenses, setExpenses] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [paidSettlements, setPaidSettlements] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Form States
  const [newMemberId, setNewMemberId] = useState('');
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expPaidBy, setExpPaidBy] = useState(currentUserId || '');
  const [expSplitChecked, setExpSplitChecked] = useState({});
  const [expenseLoading, setExpenseLoading] = useState(false);

  // Compute Balances
  const balances = useMemo(() => {
    let owed = 0;
    let owe = 0;
    settlements.forEach(s => {
      if (s.status === 'PENDING') {
        if (s.toUser === currentUserId) owed += Number(s.amount);
        if (s.fromUser === currentUserId) owe += Number(s.amount);
      }
    });
    return { owed, owe, net: owed - owe };
  }, [settlements, currentUserId]);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [groupRes, expRes, setRes, histRes, membersRes] = await Promise.all([
        getGroup(groupId),
        getGroupExpenses(groupId).catch(() => ({ data: [] })),
        getGroupSettlements(groupId).catch(() => ({ data: [] })),
        getGroupSettlementHistory(groupId).catch(() => ({ data: [] })),
        getGroupMembers(groupId).catch(() => ({ data: [] }))
      ]);

      const groupData = groupRes.data;
      groupData.members = membersRes.data;
      setGroup(groupData);

      const mMap = {};
      const initialSplits = {};
      if (groupData.members) {
        groupData.members.forEach(m => {
          mMap[m.id] = m;
          initialSplits[m.id] = true;
        });
      }
      setMembersMap(mMap);
      setExpSplitChecked(initialSplits);
      
      if (!expPaidBy && groupData.members?.length > 0) {
        setExpPaidBy(groupData.members[0].id);
      }

      setExpenses(expRes.data || []);
      setSettlements(setRes.data || []);
      setPaidSettlements(histRes.data || []);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [groupId, expPaidBy]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time synchronization
  const { isConnected } = useWebSocket(groupId, () => {
    loadData(true); // Silent reload on REFRESH signal
  });

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newMemberId) return;
    try {
      await addMember(groupId, newMemberId);
      toast.success('Member added 👋');
      setNewMemberId('');
      loadData(true);
    } catch (err) {
      toast.error('Failed to add member');
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expDesc || !expAmount) return toast.error('Check your fields!');
    const selectedMembers = Object.keys(expSplitChecked).filter(id => expSplitChecked[id]).map(id => parseInt(id));
    if (selectedMembers.length === 0) return toast.error('Select members');

    setExpenseLoading(true);
    try {
      await addExpense(parseInt(groupId), parseInt(expPaidBy), parseFloat(expAmount), expDesc, selectedMembers);
      toast.success('Expense added! 💸');
      setExpDesc('');
      setExpAmount('');
      setShowExpenseForm(false);
      loadData(true);
    } catch (err) {
      toast.error('Failed to save expense');
    } finally {
      setExpenseLoading(false);
    }
  };

  if (loading && !group) return <div className="page-wrapper"><Navbar showBack /><div className="container"><LoadingSkeleton count={5} /></div></div>;
  if (!group) return <div className="page-wrapper"><Navbar showBack /><div className="container text-center mt-4">Group not found</div></div>;

  return (
    <div className="page-wrapper">
      <Navbar showBack title={group.name} />
      
      <div className="container">
        {/* Balance Bar */}
        <div className="balance-bar">
          <div className="balance-col">
            <span className="balance-label">You get</span>
            <span className="balance-amt text-success">₹{balances.owed.toFixed(2)}</span>
          </div>
          <div className="balance-col">
            <span className="balance-label">You owe</span>
            <span className="balance-amt text-danger">₹{balances.owe.toFixed(2)}</span>
          </div>
          <div className="balance-col">
            <div className="flex items-center justify-center gap-2 mb-1">
              <span className="balance-label">Net</span>
              {isConnected && <div className="live-badge">Live</div>}
            </div>
            <span className={`balance-amt ${balances.net > 0 ? 'text-success' : balances.net < 0 ? 'text-danger' : ''}`}>
              ₹{Math.abs(balances.net).toFixed(2)}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs">
          <div className={`tab ${activeTab === 'expenses' ? 'active' : ''}`} onClick={() => setActiveTab('expenses')}>Expenses</div>
          <div className={`tab ${activeTab === 'settlements' ? 'active' : ''}`} onClick={() => setActiveTab('settlements')}>Settlements</div>
          <div className={`tab ${activeTab === 'members' ? 'active' : ''}`} onClick={() => setActiveTab('members')}>Members</div>
        </div>

        {/* EXPENSES TAB */}
        {activeTab === 'expenses' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 style={{ margin: 0 }}>Timeline</h3>
              <button className="btn btn-primary btn-sm" onClick={() => setShowExpenseForm(!showExpenseForm)}>
                {showExpenseForm ? 'Cancel' : '+ Add Expense'}
              </button>
            </div>

            {showExpenseForm && (
              <div className="card mb-4" style={{ backgroundColor: '#fff' }}>
                <form onSubmit={handleAddExpense}>
                  <div className="flex gap-4">
                    <div className="form-group" style={{ flex: 2 }}>
                      <label>Description</label>
                      <input type="text" className="form-control" value={expDesc} onChange={e => setExpDesc(e.target.value)} placeholder="e.g. Dinner" />
                    </div>
                    <div className="form-group" style={{ flex: 1 }}>
                      <label>Amount (₹)</label>
                      <input type="number" step="0.01" className="form-control" value={expAmount} onChange={e => setExpAmount(e.target.value)} placeholder="0.00" />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Splitting with</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '8px' }}>
                      {group.members?.map(m => (
                        <label key={m.id} className="flex items-center gap-2" style={{ fontSize: '13px', cursor: 'pointer' }}>
                          <input type="checkbox" checked={expSplitChecked[m.id] || false} onChange={e => setExpSplitChecked({...expSplitChecked, [m.id]: e.target.checked})} />
                          {m.name}
                        </label>
                      ))}
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary w-full mt-4" disabled={expenseLoading}>
                    {expenseLoading ? 'Saving...' : 'Add Expense'}
                  </button>
                </form>
              </div>
            )}

            {expenses.length === 0 ? (
              <div className="empty-state">
                <div className="empty-emoji">💸</div>
                <p className="empty-text">No expenses yet. Add the first one!</p>
              </div>
            ) : (
              <div className="expense-list">
                {expenses.map(exp => (
                  <ExpenseCard key={exp.id} expense={exp} membersMap={membersMap} onDelete={() => loadData(true)} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* SETTLEMENTS TAB */}
        {activeTab === 'settlements' && (
          <div>
            <h3 className="mb-4">Balances</h3>
            {settlements.filter(s => s.status === 'PENDING').length === 0 ? (
              <div className="empty-state">
                <div className="empty-emoji">🎉</div>
                <p className="empty-text" style={{ color: 'var(--primary)', fontWeight: 600 }}>All settled up!</p>
              </div>
            ) : (
              <div className="settlement-list">
                {settlements.filter(s => s.status === 'PENDING').map(s => (
                  <SettlementCard key={s.id} settlement={s} membersMap={membersMap} onSettled={() => loadData(true)} />
                ))}
              </div>
            )}
            {paidSettlements.length > 0 && (
              <div style={{ marginTop: '32px' }}>
                <p className="text-muted text-sm mb-4" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>HISTORY</p>
                <div className="settlement-list" style={{ opacity: 0.6 }}>
                  {paidSettlements.map(s => <SettlementCard key={s.id} settlement={s} membersMap={membersMap} />) }
                </div>
              </div>
            )}
            {/* RAW VIEW IN SETTLEMENTS */}
            {settlementView === 'raw' && (
               <div className="expense-list mt-8">
                 <p className="text-muted text-sm mb-4" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>RAW TIMELINE</p>
                 {expenses.map(exp => (
                   <ExpenseCard key={exp.id} expense={exp} membersMap={membersMap} onDelete={() => loadData(true)} />
                 ))}
               </div>
            )}
          </div>
        )}

        {/* MEMBERS TAB */}
        {activeTab === 'members' && (
          <div>
            <div className="card mb-4 text-center">
              <h4 style={{ marginBottom: '12px' }}>Add by ID</h4>
              <form onSubmit={handleAddMember} className="flex gap-2">
                <input type="number" className="form-control" placeholder="User ID" value={newMemberId} onChange={e => setNewMemberId(e.target.value)} />
                <button type="submit" className="btn btn-primary">Add</button>
              </form>
            </div>

            <div className="card">
              <h4 style={{ marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>Members ({group.members?.length || 0})</h4>
              <div className="member-list">
                {group.members?.map(m => (
                  <div key={m.id} className="flex items-center gap-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#f1f1f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 600, color: 'var(--text-muted)' }}>
                      {m.name.charAt(0)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '14px' }}>{m.name}</div>
                      <div className="text-muted" style={{ fontSize: '12px' }}>{m.email}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GroupDetailPage;
