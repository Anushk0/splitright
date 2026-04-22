package com.splitright.settlementservice.dto;

import java.math.BigDecimal;

public record SettlementResponse(
    Long id,
    Long groupId,
    Long fromUser,
    Long toUser,
    BigDecimal amount,
    String status
) {}
