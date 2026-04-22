package com.splitright.expenseservice.service;

import com.splitright.expenseservice.client.UserGroupClient;
import com.splitright.expenseservice.client.dto.MemberUserDto;
import com.splitright.expenseservice.dto.ExpenseEvent;
import com.splitright.expenseservice.dto.ExpenseRequest;
import com.splitright.expenseservice.kafka.ExpenseEventProducer;
import com.splitright.expenseservice.model.Expense;
import com.splitright.expenseservice.model.ExpenseSplit;
import com.splitright.expenseservice.repository.ExpenseRepository;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.messaging.simp.SimpMessagingTemplate;

@Service
public class ExpenseService {

    private static final Logger LOGGER = LoggerFactory.getLogger(ExpenseService.class);

    private final ExpenseRepository expenseRepository;
    private final ExpenseEventProducer expenseEventProducer;
    private final UserGroupClient userGroupClient;
    private final SimpMessagingTemplate messagingTemplate;

    public ExpenseService(
            ExpenseRepository expenseRepository,
            ExpenseEventProducer expenseEventProducer,
            UserGroupClient userGroupClient,
            SimpMessagingTemplate messagingTemplate) {
        this.expenseRepository = expenseRepository;
        this.expenseEventProducer = expenseEventProducer;
        this.userGroupClient = userGroupClient;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public Expense addExpense(ExpenseRequest request) {
        if (request.getMemberIds() == null || request.getMemberIds().isEmpty()) {
            throw new IllegalArgumentException("memberIds must not be empty");
        }

        List<MemberUserDto> groupMembers = userGroupClient.listGroupMembers(request.getGroupId());
        Set<Long> allowedIds = groupMembers.stream().map(MemberUserDto::getId).collect(Collectors.toSet());
        if (!allowedIds.contains(request.getPaidBy())) {
            throw new IllegalArgumentException("paidBy user is not a member of the group");
        }
        for (Long memberId : request.getMemberIds()) {
            if (!allowedIds.contains(memberId)) {
                throw new IllegalArgumentException("User " + memberId + " is not a member of the group");
            }
        }

        List<Long> memberIds = new ArrayList<>(request.getMemberIds());
        int memberCount = memberIds.size();

        Expense expense = getExpense(request, memberCount, memberIds);

        Expense persisted = expenseRepository.save(expense);
        LOGGER.info(
                "Expense created id={} groupId={} paidBy={} amount={} memberCount={}",
                persisted.getId(),
                persisted.getGroupId(),
                persisted.getPaidBy(),
                persisted.getAmount(),
                memberCount);

        ExpenseEvent event = new ExpenseEvent(
                persisted.getId(),
                persisted.getGroupId(),
                persisted.getPaidBy(),
                persisted.getAmount(),
                new ArrayList<>(memberIds));
        expenseEventProducer.publish(event);

        // Broadcast real-time refresh signal
        messagingTemplate.convertAndSend("/topic/group/" + persisted.getGroupId(), "REFRESH");

        return persisted;
    }

    private static Expense getExpense(ExpenseRequest request, int memberCount, List<Long> memberIds) {
        BigDecimal unit = request.getAmount().divide(BigDecimal.valueOf(memberCount), 2, RoundingMode.HALF_UP);
        BigDecimal allocated = BigDecimal.ZERO;
        List<BigDecimal> shares = new ArrayList<>(memberCount);
        for (int i = 0; i < memberCount - 1; i++) {
            shares.add(unit);
            allocated = allocated.add(unit);
        }
        shares.add(request.getAmount().subtract(allocated).setScale(2, RoundingMode.HALF_UP));

        Expense expense = new Expense();
        expense.setGroupId(request.getGroupId());
        expense.setPaidBy(request.getPaidBy());
        expense.setAmount(request.getAmount());
        expense.setDescription(request.getDescription());

        List<ExpenseSplit> splits = new ArrayList<>();
        for (int i = 0; i < memberCount; i++) {
            ExpenseSplit split = new ExpenseSplit();
            split.setExpense(expense);
            split.setUserId(memberIds.get(i));
            split.setShareAmount(shares.get(i));
            splits.add(split);
        }
        expense.setSplits(splits);
        return expense;
    }

    @Transactional(readOnly = true)
    public List<Expense> listByGroup(Long groupId) {
        return expenseRepository.findByGroupIdOrderByIdAsc(groupId);
    }

    @Transactional(readOnly = true)
    public Expense getById(Long id) {
        return expenseRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("Expense not found"));
    }

    @Transactional
    public void deleteById(Long id) {
        if (!expenseRepository.existsById(id)) {
            throw new EntityNotFoundException("Expense not found");
        }
        expenseRepository.deleteById(id);
    }
}
