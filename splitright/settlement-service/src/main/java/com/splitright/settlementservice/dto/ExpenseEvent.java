package com.splitright.settlementservice.dto;

import java.math.BigDecimal;
import java.util.List;

public class ExpenseEvent {

    private Long expenseId;
    private Long groupId;
    private Long paidBy;
    private BigDecimal amount;
    private List<Long> memberIds;

    public ExpenseEvent() {}

    public ExpenseEvent(Long expenseId, Long groupId, Long paidBy, BigDecimal amount, List<Long> memberIds) {
        this.expenseId = expenseId;
        this.groupId = groupId;
        this.paidBy = paidBy;
        this.amount = amount;
        this.memberIds = memberIds;
    }

    public Long getExpenseId() { return expenseId; }
    public void setExpenseId(Long expenseId) { this.expenseId = expenseId; }

    public Long getGroupId() { return groupId; }
    public void setGroupId(Long groupId) { this.groupId = groupId; }

    public Long getPaidBy() { return paidBy; }
    public void setPaidBy(Long paidBy) { this.paidBy = paidBy; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public List<Long> getMemberIds() { return memberIds; }
    public void setMemberIds(List<Long> memberIds) { this.memberIds = memberIds; }
}
