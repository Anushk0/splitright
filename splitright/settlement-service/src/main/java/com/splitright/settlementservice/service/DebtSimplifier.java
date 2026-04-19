package com.splitright.settlementservice.service;

import com.splitright.settlementservice.model.Settlement;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@Component
public class DebtSimplifier {

    public List<Settlement> simplify(Map<Long, BigDecimal> netBalance) {
        List<BalanceNode> creditors = new ArrayList<>();
        List<BalanceNode> debtors = new ArrayList<>();

        for (Map.Entry<Long, BigDecimal> entry : netBalance.entrySet()) {
            if (entry.getKey() == null || entry.getValue() == null) continue;
            BigDecimal value = entry.getValue().setScale(2, RoundingMode.HALF_UP);
            int cmp = value.compareTo(BigDecimal.ZERO);
            if (cmp > 0) {
                creditors.add(new BalanceNode(entry.getKey(), value));
            } else if (cmp < 0) {
                debtors.add(new BalanceNode(entry.getKey(), value.abs()));
            }
        }

        creditors.sort(Comparator.comparing((BalanceNode n) -> n.amount).reversed());
        debtors.sort(Comparator.comparing((BalanceNode n) -> n.amount).reversed());

        List<Settlement> results = new ArrayList<>();
        while (!creditors.isEmpty() && !debtors.isEmpty()) {
            BalanceNode creditor = creditors.get(0);
            BalanceNode debtor  = debtors.get(0);
            BigDecimal settled  = creditor.amount.min(debtor.amount).setScale(2, RoundingMode.HALF_UP);

            Settlement s = new Settlement();
            s.setFromUser(debtor.userId);
            s.setToUser(creditor.userId);
            s.setAmount(settled);
            results.add(s);

            creditor.amount = creditor.amount.subtract(settled).setScale(2, RoundingMode.HALF_UP);
            debtor.amount   = debtor.amount.subtract(settled).setScale(2, RoundingMode.HALF_UP);
            if (creditor.amount.compareTo(BigDecimal.ZERO) == 0) creditors.remove(0);
            if (debtor.amount.compareTo(BigDecimal.ZERO)   == 0) debtors.remove(0);
        }

        return results;
    }

    private static final class BalanceNode {
        final Long userId;
        BigDecimal amount;

        BalanceNode(Long userId, BigDecimal amount) {
            this.userId = userId;
            this.amount = amount;
        }
    }
}
