package com.portlogistics.operations.application.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class NotificationGenerationScheduler {

    private static final Logger log = LoggerFactory.getLogger(NotificationGenerationScheduler.class);

    private final NotificationService notificationService;

    public NotificationGenerationScheduler(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @Scheduled(
            fixedDelayString = "${portlogistics.notifications.delayed-check-ms:300000}",
            initialDelayString = "${portlogistics.notifications.delayed-initial-delay-ms:45000}"
    )
    public void generateDelayedContainerNotifications() {
        try {
            notificationService.generateContainerDelayedNotifications();
        } catch (Exception ex) {
            log.warn("notification_delayed_generation_failed error={}", ex.getMessage());
        }
    }
}
