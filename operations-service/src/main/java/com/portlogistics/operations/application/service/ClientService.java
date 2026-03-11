package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.ClientRequest;
import com.portlogistics.operations.application.dto.ClientResponse;
import com.portlogistics.operations.application.dto.ClientStatsDto;
import com.portlogistics.operations.domain.InvalidOperationException;
import com.portlogistics.operations.infrastructure.persistence.ClientEntity;
import com.portlogistics.operations.infrastructure.persistence.ClientRepository;
import com.portlogistics.operations.infrastructure.persistence.ContainerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

/**
 * CRUD for clients and stats by client (container count, TEU).
 */
@Service
public class ClientService {

    private final ClientRepository clientRepository;
    private final ContainerRepository containerRepository;

    public ClientService(ClientRepository clientRepository,
                         ContainerRepository containerRepository) {
        this.clientRepository = clientRepository;
        this.containerRepository = containerRepository;
    }

    @Transactional(readOnly = true)
    public List<ClientResponse> findAll() {
        return clientRepository.findAllByOrderByNameAsc().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ClientStatsDto> findAllWithStats() {
        return clientRepository.findAllByOrderByNameAsc().stream()
                .map(this::toStatsDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ClientResponse getById(Long id) {
        ClientEntity entity = clientRepository.findById(id)
                .orElseThrow(() -> new InvalidOperationException("Client not found: " + id));
        return toResponse(entity);
    }

    @Transactional
    public ClientResponse create(ClientRequest request) {
        ClientEntity entity = new ClientEntity();
        entity.setName(request.getName().trim());
        entity.setType(request.getType() != null && !request.getType().isBlank() ? request.getType().trim() : "B2B");
        entity.setContact(request.getContact() != null ? request.getContact().trim() : null);
        entity.setStatus(request.getStatus() != null && !request.getStatus().isBlank() ? request.getStatus().trim() : "ACTIVE");
        entity = clientRepository.save(entity);
        return toResponse(entity);
    }

    @Transactional
    public ClientResponse update(Long id, ClientRequest request) {
        ClientEntity entity = clientRepository.findById(id)
                .orElseThrow(() -> new InvalidOperationException("Client not found: " + id));
        entity.setName(request.getName().trim());
        entity.setType(request.getType() != null && !request.getType().isBlank() ? request.getType().trim() : entity.getType());
        entity.setContact(request.getContact() != null ? request.getContact().trim() : null);
        entity.setStatus(request.getStatus() != null && !request.getStatus().isBlank() ? request.getStatus().trim() : entity.getStatus());
        entity = clientRepository.save(entity);
        return toResponse(entity);
    }

    @Transactional
    public void delete(Long id) {
        ClientEntity entity = clientRepository.findById(id)
                .orElseThrow(() -> new InvalidOperationException("Client not found: " + id));
        if (!containerRepository.findByClientId(id).isEmpty()) {
            throw new InvalidOperationException("Cannot delete client: some containers are associated. Reassign or remove them first.");
        }
        clientRepository.delete(entity);
    }

    private ClientResponse toResponse(ClientEntity e) {
        ClientResponse r = new ClientResponse();
        r.setId(e.getId());
        r.setName(e.getName());
        r.setType(e.getType());
        r.setContact(e.getContact());
        r.setStatus(e.getStatus());
        r.setCreatedAt(e.getCreatedAt());
        return r;
    }

    private ClientStatsDto toStatsDto(ClientEntity e) {
        ClientStatsDto dto = new ClientStatsDto();
        dto.setId(e.getId());
        dto.setName(e.getName());
        dto.setType(e.getType());
        dto.setContact(e.getContact());
        dto.setStatus(e.getStatus());
        dto.setCreatedAt(e.getCreatedAt());
        List<com.portlogistics.operations.infrastructure.persistence.ContainerEntity> containers =
                containerRepository.findByClientId(e.getId());
        dto.setContainerCount(containers.size());
        long teu = containers.stream()
                .mapToLong(c -> "40".equals(c.getSize()) ? 2L : 1L)
                .sum();
        dto.setTeuCount(teu);
        return dto;
    }
}
