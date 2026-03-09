package com.portlogistics.operations.infrastructure.web;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.portlogistics.operations.application.dto.OperationsEventDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Broadcasts operations events to all connected SSE clients.
 */
@Component
public class OperationsEventBroadcaster {

    private static final long SSE_TIMEOUT_MS = 0; // no timeout for long-lived stream
    private static final Logger log = LoggerFactory.getLogger(OperationsEventBroadcaster.class);

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final CopyOnWriteArrayList<SseEmitter> emitters = new CopyOnWriteArrayList<>();

    public SseEmitter subscribe() {
        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT_MS);
        emitter.onCompletion(() -> emitters.remove(emitter));
        emitter.onTimeout(() -> {
            emitters.remove(emitter);
            emitter.complete();
        });
        emitter.onError((ex) -> {
            emitters.remove(emitter);
            log.debug("SSE emitter error: {}", ex.getMessage());
        });
        emitters.add(emitter);
        log.debug("SSE client connected, total subscribers: {}", emitters.size());
        return emitter;
    }

    public void broadcast(OperationsEventDto event) {
        if (emitters.isEmpty()) return;
        String data;
        try {
            data = objectMapper.writeValueAsString(event);
        } catch (Exception e) {
            log.warn("Failed to serialize event: {}", e.getMessage());
            return;
        }
        var toRemove = new CopyOnWriteArrayList<SseEmitter>();
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event()
                        .data(data, MediaType.APPLICATION_JSON)
                        .name("operation"));
            } catch (IOException e) {
                log.debug("SSE send failed, removing client: {}", e.getMessage());
                toRemove.add(emitter);
            }
        }
        emitters.removeAll(toRemove);
    }
}
