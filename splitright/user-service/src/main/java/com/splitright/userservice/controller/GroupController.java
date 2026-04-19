package com.splitright.userservice.controller;

import com.splitright.userservice.dto.AddMemberRequest;
import com.splitright.userservice.dto.GroupRequest;
import com.splitright.userservice.dto.GroupResponse;
import com.splitright.userservice.dto.UserResponse;
import com.splitright.userservice.service.GroupService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/groups")
public class GroupController {

    private final GroupService groupService;

    public GroupController(GroupService groupService) {
        this.groupService = groupService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GroupResponse createGroup(@Valid @RequestBody GroupRequest request) {
        return groupService.createGroup(request);
    }

    @PostMapping("/{id}/members")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addMember(@PathVariable Long id, @Valid @RequestBody AddMemberRequest request) {
        groupService.addMember(id, request);
    }

    @GetMapping("/{id}")
    public GroupResponse getGroup(@PathVariable Long id) {
        return groupService.getGroup(id);
    }

    @GetMapping("/{id}/members")
    public List<UserResponse> listMembers(@PathVariable Long id) {
        return groupService.listMembers(id);
    }
}
