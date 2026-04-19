package com.splitright.expenseservice.client;

import com.splitright.expenseservice.client.dto.MemberUserDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

@FeignClient(name = "user-service")
public interface UserGroupClient {

    @GetMapping("/api/groups/{groupId}/members")
    List<MemberUserDto> listGroupMembers(@PathVariable("groupId") Long groupId);
}
