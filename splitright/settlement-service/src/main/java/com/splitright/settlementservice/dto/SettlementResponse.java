package com.splitright.settlementservice.dto;

import java.math.BigDecimal;

public class SettlementResponse {

    private Long id;
    private Long groupId;
    private Long fromUser;
    private Long toUser;
    private BigDecimal amount;
    private String status;

    public SettlementResponse() {}

    public SettlementResponse(Long id, Long groupId, Long fromUser, Long toUser, BigDecimal amount, String status) {
        this.id = id;
        this.groupId = groupId;
        this.fromUser = fromUser;
        this.toUser = toUser;
        this.amount = amount;
        this.status = status;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getGroupId() { return groupId; }
    public void setGroupId(Long groupId) { this.groupId = groupId; }

    public Long getFromUser() { return fromUser; }
    public void setFromUser(Long fromUser) { this.fromUser = fromUser; }

    public Long getToUser() { return toUser; }
    public void setToUser(Long toUser) { this.toUser = toUser; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
