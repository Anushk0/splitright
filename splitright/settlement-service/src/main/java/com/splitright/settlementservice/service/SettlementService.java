package com.splitright.settlementservice.service;

import com.splitright.settlementservice.dto.ExpenseEvent;
import com.splitright.settlementservice.dto.SettlementResponse;
import com.splitright.settlementservice.model.ExpenseRecord;
import com.splitright.settlementservice.model.Settlement;
import com.splitright.settlementservice.repository.ExpenseRecordRepository;
import com.splitright.settlementservice.repository.SettlementRepository;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class SettlementService {

    private static final Logger log = LoggerFactory.getLogger(SettlementService.class);
    private static final String STATUS_PENDING = "PENDING";
    private static final String STATUS_PAID    = "PAID";

    private final SettlementRepository    settlementRepository;
    private final ExpenseRecordRepository expenseRecordRepository;
    private final DebtSimplifier          debtSimplifier;

    public SettlementService(
            SettlementRepository settlementRepository,
            ExpenseRecordRepository expenseRecordRepository,
            DebtSimplifier debtSimplifier) {
        this.settlementRepository    = settlementRepository;
        this.expenseRecordRepository = expenseRecordRepository;
        this.debtSimplifier          = debtSimplifier;
    }

    @Transactional
    public void recalculateDebts(ExpenseEvent event) {
        if (event == null || event.getGroupId() == null) return;

        log.info("Processing expense event for group {}. Paid by {}, Amount: {}", 
                event.getGroupId(), event.getPaidBy(), event.getAmount());

        // 1. Save the new expense record
        ExpenseRecord record = new ExpenseRecord();
        record.setGroupId(event.getGroupId());
        record.setPaidBy(event.getPaidBy());
        record.setAmount(event.getAmount());
        record.setMemberIds(new ArrayList<>(event.getMemberIds())); // Ensure new list
        expenseRecordRepository.save(record);

        // 2. Load ALL records for this group to recalculate net balances
        List<ExpenseRecord> allRecords = expenseRecordRepository.findByGroupId(event.getGroupId());
        if (allRecords == null) allRecords = Collections.emptyList();

        Map<Long, BigDecimal> netBalance = new HashMap<>();
        for (ExpenseRecord r : allRecords) {
            if (r.getMemberIds() == null || r.getMemberIds().isEmpty()) {
                log.warn("Skipping expense record {} - member list is empty", r.getId());
                continue;
            }

            // Creditor: Person who paid gets a positive balance update
            netBalance.merge(r.getPaidBy(), r.getAmount(), BigDecimal::add);

            // Debtors: Each member pays an equal share (negative balance update)
            List<BigDecimal> shares = equalShares(r.getAmount(), r.getMemberIds().size());
            for (int i = 0; i < r.getMemberIds().size(); i++) {
                netBalance.merge(r.getMemberIds().get(i), shares.get(i).negate(), BigDecimal::add);
            }
        }

        // 3. Purge existing PENDING settlements for this group
        settlementRepository.deleteByGroupIdAndStatus(event.getGroupId(), STATUS_PENDING);

        // 4. Simplify debts and save new PENDING settlements
        List<Settlement> newSettlements = debtSimplifier.simplify(netBalance);
        if (newSettlements != null && !newSettlements.isEmpty()) {
            newSettlements.forEach(s -> {
                s.setGroupId(event.getGroupId());
                s.setStatus(STATUS_PENDING);
            });
            settlementRepository.saveAll(newSettlements);
            log.info("Generated {} new settlements for group {}", newSettlements.size(), event.getGroupId());
        }
    }

    private static List<BigDecimal> equalShares(BigDecimal total, int n) {
        if (n <= 0 || total == null) return Collections.emptyList();
        BigDecimal unit = total.divide(BigDecimal.valueOf(n), 2, RoundingMode.HALF_UP);
        List<BigDecimal> list = new ArrayList<>(n);
        BigDecimal sum = BigDecimal.ZERO;
        for (int i = 0; i < n - 1; i++) {
            list.add(unit);
            sum = sum.add(unit);
        }
        list.add(total.subtract(sum).setScale(2, RoundingMode.HALF_UP));
        return list;
    }

    @Transactional(readOnly = true)
    public List<SettlementResponse> listGroupDebts(Long groupId) {
        if (groupId == null) return Collections.emptyList();
        
        List<Settlement> settlements = settlementRepository.findByGroupIdAndStatusOrderByIdAsc(groupId, STATUS_PENDING);
        return Optional.ofNullable(settlements)
                .orElse(Collections.emptyList())
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<SettlementResponse> listGroupHistory(Long groupId) {
        if (groupId == null) return Collections.emptyList();

        List<Settlement> history = settlementRepository.findByGroupIdAndStatusOrderByIdAsc(groupId, STATUS_PAID);
        return Optional.ofNullable(history)
                .orElse(Collections.emptyList())
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<SettlementResponse> listUserBalances(Long userId) {
        if (userId == null) return Collections.emptyList();

        List<Settlement> involved = settlementRepository.findByUserInvolved(userId);
        return Optional.ofNullable(involved)
                .orElse(Collections.emptyList())
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public SettlementResponse markPaid(Long id) {
        if (id == null) throw new IllegalArgumentException("Settlement ID must not be null");
        
        Settlement settlement = settlementRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Settlement not found: " + id));
        settlement.setStatus(STATUS_PAID);
        return toResponse(settlementRepository.save(settlement));
    }

    private SettlementResponse toResponse(Settlement s) {
        if (s == null) return null;
        return new SettlementResponse(
                s.getId(), 
                s.getGroupId(), 
                s.getFromUser(),
                s.getToUser(), 
                s.getAmount() != null ? s.getAmount() : BigDecimal.ZERO, 
                s.getStatus()
        );
    }
}
