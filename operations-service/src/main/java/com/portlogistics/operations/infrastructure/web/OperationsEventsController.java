package com.portlogistics.operations.infrastructure.web;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Server-Sent Events endpoint for real-time operations stream.
 * Clients subscribe via GET /events/stream; events are pushed when gate-in, gate-out, move, or assign occur.
 */
@RestController
@RequestMapping("/events")
public class OperationsEventsController {

    private final OperationsEventBroadcaster broadcaster;

    public OperationsEventsController(OperationsEventBroadcaster broadcaster) {
        this.broadcaster = broadcaster;
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream() {
        return broadcaster.subscribe();
    }
}
