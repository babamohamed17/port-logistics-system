package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.YardSlotResponse;
import com.portlogistics.operations.infrastructure.persistence.ContainerEntity;
import com.portlogistics.operations.infrastructure.persistence.LocationSlotEntity;
import com.portlogistics.operations.infrastructure.persistence.LocationSlotRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class YardSlotService {

    private final LocationSlotRepository locationSlotRepository;

    public YardSlotService(LocationSlotRepository locationSlotRepository) {
        this.locationSlotRepository = locationSlotRepository;
    }

    @Transactional(readOnly = true)
    public List<YardSlotResponse> getAllSlots() {
        return locationSlotRepository.findAllWithContainer().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    private YardSlotResponse toResponse(LocationSlotEntity s) {
        YardSlotResponse r = new YardSlotResponse();
        r.setId(s.getId());
        r.setSlotCode(s.getSlotCode());
        r.setZone(s.getZone());
        r.setStack(s.getStack());
        r.setTier(s.getTier());
        r.setRow(s.getRow());
        r.setStatus(s.getStatus() != null ? s.getStatus().name() : null);
        ContainerEntity c = s.getCurrentContainer();
        if (c != null) {
            r.setContainerId(c.getId());
            r.setContainerNumber(c.getContainerNumber());
            r.setContainerSize(c.getSize());
            r.setContainerType(c.getType());
            r.setContainerStatus(c.getStatus() != null ? c.getStatus().name() : null);
        }
        return r;
    }
}
