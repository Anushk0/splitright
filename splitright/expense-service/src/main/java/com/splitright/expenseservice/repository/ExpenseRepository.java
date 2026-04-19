package com.splitright.expenseservice.repository;

import com.splitright.expenseservice.model.Expense;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    List<Expense> findByGroupIdOrderByIdAsc(Long groupId);
}
