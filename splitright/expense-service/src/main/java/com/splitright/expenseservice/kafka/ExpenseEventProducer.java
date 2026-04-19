package com.splitright.expenseservice.kafka;

import com.splitright.expenseservice.dto.ExpenseEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
public class ExpenseEventProducer {

    public static final String TOPIC_EXPENSE_ADDED = "expense-added";

    private static final Logger log = LoggerFactory.getLogger(ExpenseEventProducer.class);

    private final KafkaTemplate<String, ExpenseEvent> kafkaTemplate;

    public ExpenseEventProducer(KafkaTemplate<String, ExpenseEvent> kafkaTemplate) {
        this.kafkaTemplate = kafkaTemplate;
    }

    public void publish(ExpenseEvent event) {
        log.info(
                "Publishing Kafka event topic={} key={} expenseId={} groupId={}",
                TOPIC_EXPENSE_ADDED,
                event.getGroupId(),
                event.getExpenseId(),
                event.getGroupId());
        kafkaTemplate.send(TOPIC_EXPENSE_ADDED, String.valueOf(event.getGroupId()), event);
    }
}
