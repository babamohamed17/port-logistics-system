package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.AssignContainerToVesselRequest;
import com.portlogistics.operations.application.dto.GateOutRequest;
import com.portlogistics.operations.application.dto.MoveContainerRequest;
import com.portlogistics.operations.domain.AssignmentType;
import com.portlogistics.operations.domain.ContainerStatus;
import com.portlogistics.operations.domain.InvalidOperationException;
import com.portlogistics.operations.domain.MovementType;
import com.portlogistics.operations.infrastructure.persistence.AssignmentRepository;
import com.portlogistics.operations.infrastructure.persistence.ClientRepository;
import com.portlogistics.operations.infrastructure.persistence.ContainerEntity;
import com.portlogistics.operations.infrastructure.persistence.ContainerRepository;
import com.portlogistics.operations.infrastructure.persistence.LocationSlotRepository;
import com.portlogistics.operations.infrastructure.persistence.MovementRepository;
import com.portlogistics.operations.infrastructure.persistence.VesselEntity;
import com.portlogistics.operations.infrastructure.persistence.VesselRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class TerminalOperationsServiceTest {

    @Test
    void assignDischarge_rejectsWhenContainerNotLoaded() {
        ContainerRepository containerRepository = mock(ContainerRepository.class);
        MovementRepository movementRepository = mock(MovementRepository.class);
        LocationSlotRepository locationSlotRepository = mock(LocationSlotRepository.class);
        AssignmentRepository assignmentRepository = mock(AssignmentRepository.class);
        VesselRepository vesselRepository = mock(VesselRepository.class);
        ClientRepository clientRepository = mock(ClientRepository.class);

        ContainerEntity container = new ContainerEntity();
        container.setId(11L);
        container.setStatus(ContainerStatus.IN_YARD);
        VesselEntity vessel = new VesselEntity();
        vessel.setId(22L);
        when(containerRepository.findById(11L)).thenReturn(Optional.of(container));
        when(vesselRepository.findById(22L)).thenReturn(Optional.of(vessel));

        TerminalOperationsService service = new TerminalOperationsService(
                containerRepository, movementRepository, locationSlotRepository, assignmentRepository, vesselRepository, clientRepository);

        AssignContainerToVesselRequest request = new AssignContainerToVesselRequest();
        request.setContainerId(11L);
        request.setVesselId(22L);
        request.setAssignmentType(AssignmentType.DISCHARGE);

        assertThatThrownBy(() -> service.assignContainerToVessel(request))
                .isInstanceOf(InvalidOperationException.class)
                .hasMessageContaining("requires container currently loaded");
    }

    @Test
    void moveLoad_rejectsWhenContainerNotAssigned() {
        ContainerRepository containerRepository = mock(ContainerRepository.class);
        MovementRepository movementRepository = mock(MovementRepository.class);
        LocationSlotRepository locationSlotRepository = mock(LocationSlotRepository.class);
        AssignmentRepository assignmentRepository = mock(AssignmentRepository.class);
        VesselRepository vesselRepository = mock(VesselRepository.class);
        ClientRepository clientRepository = mock(ClientRepository.class);

        ContainerEntity container = new ContainerEntity();
        container.setId(10L);
        container.setStatus(ContainerStatus.IN_YARD);
        when(containerRepository.findById(10L)).thenReturn(Optional.of(container));

        TerminalOperationsService service = new TerminalOperationsService(
                containerRepository, movementRepository, locationSlotRepository, assignmentRepository, vesselRepository, clientRepository);

        MoveContainerRequest request = new MoveContainerRequest();
        request.setContainerId(10L);
        request.setMovementType(MovementType.LOAD);
        request.setVesselId(22L);

        assertThatThrownBy(() -> service.moveContainer(request))
                .isInstanceOf(InvalidOperationException.class)
                .hasMessageContaining("LOAD requires ASSIGNED");
    }

    @Test
    void gateOut_rejectsWhenContainerAssigned() {
        ContainerRepository containerRepository = mock(ContainerRepository.class);
        MovementRepository movementRepository = mock(MovementRepository.class);
        LocationSlotRepository locationSlotRepository = mock(LocationSlotRepository.class);
        AssignmentRepository assignmentRepository = mock(AssignmentRepository.class);
        VesselRepository vesselRepository = mock(VesselRepository.class);
        ClientRepository clientRepository = mock(ClientRepository.class);

        ContainerEntity container = new ContainerEntity();
        container.setId(10L);
        container.setStatus(ContainerStatus.ASSIGNED);
        when(containerRepository.findById(10L)).thenReturn(Optional.of(container));

        TerminalOperationsService service = new TerminalOperationsService(
                containerRepository, movementRepository, locationSlotRepository, assignmentRepository, vesselRepository, clientRepository);

        GateOutRequest request = new GateOutRequest();
        request.setContainerId(10L);

        assertThatThrownBy(() -> service.gateOut(request))
                .isInstanceOf(InvalidOperationException.class)
                .hasMessageContaining("assigned");
    }
}
