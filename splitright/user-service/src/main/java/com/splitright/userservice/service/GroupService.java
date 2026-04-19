package com.splitright.userservice.service;

import com.splitright.userservice.dto.AddMemberRequest;
import com.splitright.userservice.dto.GroupRequest;
import com.splitright.userservice.dto.GroupResponse;
import com.splitright.userservice.dto.UserResponse;
import com.splitright.userservice.model.Group;
import com.splitright.userservice.model.User;
import com.splitright.userservice.repository.GroupRepository;
import com.splitright.userservice.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class GroupService {

    private final GroupRepository groupRepository;
    private final UserRepository userRepository;

    public GroupService(GroupRepository groupRepository, UserRepository userRepository) {
        this.groupRepository = groupRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public GroupResponse createGroup(GroupRequest request) {
        User creator = userRepository.findById(request.getCreatedBy())
                .orElseThrow(() -> new EntityNotFoundException("Creating user not found"));
        Group group = new Group();
        group.setName(request.getName());
        group.setCreatedBy(request.getCreatedBy());
        group.getMembers().add(creator);
        Group saved = groupRepository.save(group);
        return new GroupResponse(saved.getId(), saved.getName(), saved.getCreatedBy());
    }

    @Transactional
    public void addMember(Long groupId, AddMemberRequest request) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new EntityNotFoundException("Group not found"));
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new EntityNotFoundException("User not found"));
        group.getMembers().add(user);
        groupRepository.save(group);
    }

    @Transactional(readOnly = true)
    public GroupResponse getGroup(Long groupId) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new EntityNotFoundException("Group not found"));
        return new GroupResponse(group.getId(), group.getName(), group.getCreatedBy());
    }

    @Transactional(readOnly = true)
    public List<UserResponse> listMembers(Long groupId) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new EntityNotFoundException("Group not found"));
        return group.getMembers().stream()
                .map(u -> new UserResponse(u.getId(), u.getName(), u.getEmail()))
                .collect(Collectors.toList());
    }
}
