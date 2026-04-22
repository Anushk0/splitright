package com.splitright.settlementservice.controller;

import com.splitright.settlementservice.dto.SettlementResponse;
import com.splitright.settlementservice.service.SettlementService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/settlements")
public class SettlementController {

    private final SettlementService settlementService;

    public SettlementController(SettlementService settlementService) {
        this.settlementService = settlementService;
    }

    @GetMapping("/group/{groupId}")
    public ResponseEntity<List<SettlementResponse>> getByGroup(@PathVariable Long groupId) {
        return ResponseEntity.ok(settlementService.listGroupDebts(groupId));
    }

    @GetMapping("/group/{groupId}/history")
    public ResponseEntity<List<SettlementResponse>> getHistory(@PathVariable Long groupId) {
        return ResponseEntity.ok(settlementService.listGroupHistory(groupId));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<SettlementResponse>> listUserBalances(@PathVariable Long userId) {
        return ResponseEntity.ok(settlementService.listUserBalances(userId));
    }


    @PutMapping("/{id}/pay")
    public ResponseEntity<SettlementResponse> markPaid(@PathVariable Long id) {
        return ResponseEntity.ok(settlementService.markPaid(id));
    }
}