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
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@Service
public class SettlementService {
    @PersistenceContext
    private EntityManager entityManager;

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
        log.info("=== KAFKA EVENT RECEIVED ===");
        log.info("groupId={} paidBy={} amount={} memberIds={}",
                event.getGroupId(),
                event.getPaidBy(),
                event.getAmount(),
                event.getMemberIds()
        );

        ExpenseRecord record = new ExpenseRecord();
        record.setGroupId(event.getGroupId());
        record.setPaidBy(event.getPaidBy());
        record.setAmount(event.getAmount());
        record.setMemberIds(event.getMemberIds());
        expenseRecordRepository.save(record);

        entityManager.flush();
        entityManager.clear();

        List<ExpenseRecord> allRecords = expenseRecordRepository.findByGroupId(event.getGroupId());

        // ADD THIS — tells you immediately if old records are loading memberIds correctly
        allRecords.forEach(r -> log.info(
                "  ExpenseRecord id={} paidBy={} amount={} memberIds={}",
                r.getId(), r.getPaidBy(), r.getAmount(), r.getMemberIds()
        ));

        Map<Long, BigDecimal> netBalance = new HashMap<>();
        for (ExpenseRecord r : allRecords) {
            if (r.getMemberIds() == null || r.getMemberIds().isEmpty()) {
                log.warn("  SKIPPING record id={} — memberIds is empty!", r.getId()); // ADD THIS
                continue;
            }

            netBalance.merge(r.getPaidBy(), r.getAmount(), BigDecimal::add);

            List<BigDecimal> shares = equalShares(r.getAmount(), r.getMemberIds().size());
            for (int i = 0; i < r.getMemberIds().size(); i++) {
                netBalance.merge(r.getMemberIds().get(i), shares.get(i).negate(), BigDecimal::add);
            }
        }

        log.info("Net balances for groupId={}: {}", event.getGroupId(), netBalance); // ADD THIS

        settlementRepository.deleteByGroupIdAndStatus(event.getGroupId(), STATUS_PENDING);

        List<Settlement> newSettlements = debtSimplifier.simplify(netBalance);
        newSettlements.forEach(s -> {
            s.setGroupId(event.getGroupId());
            s.setStatus(STATUS_PENDING);
        });
        settlementRepository.saveAll(newSettlements);
    }

    private static List<BigDecimal> equalShares(BigDecimal total, int n) {
        if (n <= 0) return List.of();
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
        return settlementRepository.findByGroupIdOrderByIdAsc(groupId).stream()
                .filter(s -> STATUS_PENDING.equals(s.getStatus()))
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<SettlementResponse> listGroupHistory(Long groupId) {
        return settlementRepository.findByGroupIdAndStatusOrderByIdAsc(groupId, STATUS_PAID).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<SettlementResponse> listUserBalances(Long userId) {
        return settlementRepository.findByUserInvolved(userId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public SettlementResponse markPaid(Long id) {
        Settlement settlement = settlementRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Settlement not found: " + id));
        settlement.setStatus(STATUS_PAID);
        return toResponse(settlementRepository.save(settlement));
    }

    private SettlementResponse toResponse(Settlement s) {
        return new SettlementResponse(
                s.getId(), s.getGroupId(), s.getFromUser(),
                s.getToUser(), s.getAmount(), s.getStatus());
    }
}
