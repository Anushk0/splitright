package com.splitright.expenseservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ExpenseEvent {

    private Long expenseId;
    private Long groupId;
    private Long paidBy;
    private BigDecimal amount;
    private List<Long> memberIds;
}
