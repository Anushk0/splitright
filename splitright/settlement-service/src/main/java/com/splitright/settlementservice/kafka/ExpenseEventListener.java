package com.splitright.settlementservice.kafka;

import com.splitright.settlementservice.dto.ExpenseEvent;
import com.splitright.settlementservice.service.SettlementService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class ExpenseEventListener {

    private static final Logger log = LoggerFactory.getLogger(ExpenseEventListener.class);

    private final SettlementService settlementService;

    public ExpenseEventListener(SettlementService settlementService) {
        this.settlementService = settlementService;
    }

    @KafkaListener(
            topics = "expense-added",
            groupId = "settlement-group",
            containerFactory = "expenseKafkaListenerContainerFactory")
    public void onExpenseAdded(ExpenseEvent event) {
        log.info(
                "Kafka event received topic=expense-added expenseId={} groupId={} paidBy={} amount={} members={}",
                event.getExpenseId(),
                event.getGroupId(),
                event.getPaidBy(),
                event.getAmount(),
                event.getMemberIds());
        settlementService.recalculateDebts(event);
    }
}
