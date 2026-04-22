package com.splitright.expenseservice.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class ActiveUserService {

    private static final Logger LOGGER = LoggerFactory.getLogger(ActiveUserService.class);
    private final SimpMessagingTemplate messagingTemplate;
    private final Set<String> activeSessions = ConcurrentHashMap.newKeySet();

    public ActiveUserService(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    @EventListener
    public void handleWebSocketConnectListener(SessionConnectedEvent event) {
        String sessionId = (String) event.getMessage().getHeaders().get("simpSessionId");
        activeSessions.add(sessionId);
        broadcastUserCount();
        LOGGER.info("User connected: session={}. Total active: {}", sessionId, activeSessions.size());
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        String sessionId = event.getSessionId();
        activeSessions.remove(sessionId);
        broadcastUserCount();
        LOGGER.info("User disconnected: session={}. Total active: {}", sessionId, activeSessions.size());
    }

    private void broadcastUserCount() {
        messagingTemplate.convertAndSend("/topic/active-users", activeSessions.size());
    }
}
