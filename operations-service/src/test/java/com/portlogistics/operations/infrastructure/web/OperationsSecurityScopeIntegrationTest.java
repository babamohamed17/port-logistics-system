package com.portlogistics.operations.infrastructure.web;

import com.portlogistics.operations.application.dto.ContainerTrackingResponse;
import com.portlogistics.operations.application.service.AgentOperationsService;
import com.portlogistics.operations.application.service.AllMovementsService;
import com.portlogistics.operations.application.service.AutoEtaHookService;
import com.portlogistics.operations.application.service.ClientPortalService;
import com.portlogistics.operations.application.service.ContainerTrackingService;
import com.portlogistics.operations.application.service.EtaPredictionService;
import com.portlogistics.operations.application.service.GovernancePolicyService;
import com.portlogistics.operations.application.service.NotificationService;
import com.portlogistics.operations.application.service.TerminalOperationsService;
import com.portlogistics.operations.application.service.VesselService;
import com.portlogistics.operations.application.service.YardSlotService;
import com.portlogistics.operations.infrastructure.persistence.VesselRepository;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

import static org.mockito.Mockito.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class OperationsSecurityScopeIntegrationTest {

    private static final String JWT_SECRET = "port-logistics-jwt-secret-change-in-production-min-256-bits";
    private MockMvc mockMvc;
    private ContainerTrackingService containerTrackingService;

    @BeforeEach
    void setUp() {
        TerminalOperationsService terminalOperationsService = mock(TerminalOperationsService.class);
        containerTrackingService = mock(ContainerTrackingService.class);
        AllMovementsService allMovementsService = mock(AllMovementsService.class);
        YardSlotService yardSlotService = mock(YardSlotService.class);
        OperationsEventBroadcaster eventBroadcaster = mock(OperationsEventBroadcaster.class);
        VesselRepository vesselRepository = mock(VesselRepository.class);
        VesselService vesselService = mock(VesselService.class);
        ClientPortalService clientPortalService = mock(ClientPortalService.class);
        GovernancePolicyService governancePolicyService = mock(GovernancePolicyService.class);
        AgentOperationsService agentOperationsService = mock(AgentOperationsService.class);
        NotificationService notificationService = mock(NotificationService.class);
        EtaPredictionService etaPredictionService = mock(EtaPredictionService.class);
        AutoEtaHookService autoEtaHookService = mock(AutoEtaHookService.class);

        OperationsController controller = new OperationsController(
                terminalOperationsService,
                containerTrackingService,
                allMovementsService,
                yardSlotService,
                eventBroadcaster,
                vesselRepository,
                vesselService,
                clientPortalService,
                governancePolicyService,
                agentOperationsService,
                notificationService,
                etaPredictionService,
                autoEtaHookService
        );

        JwtIdentityFilter jwtIdentityFilter = new JwtIdentityFilter(JWT_SECRET);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new InvalidOperationHandler())
                .addFilters(jwtIdentityFilter)
                .build();
    }

    @Test
    void rejectsDirectCallWithoutAuthorization() throws Exception {
        mockMvc.perform(get("/containers/search").param("containerNumber", "MSCU1234567"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void ignoresForgedClientHeaderAndUsesClientIdFromJwt() throws Exception {
        ContainerTrackingResponse response = new ContainerTrackingResponse();
        response.setContainerNumber("MSCU1234567");
        response.setClientId(7L);
        when(containerTrackingService.searchByContainerNumber("MSCU1234567", 7L)).thenReturn(response);

        mockMvc.perform(get("/containers/search")
                        .param("containerNumber", "MSCU1234567")
                        .header(AUTHORIZATION, "Bearer " + createToken("CLIENT", 7L))
                        .header("X-Client-Id", "999"))
                .andExpect(status().isOk());

        verify(containerTrackingService).searchByContainerNumber("MSCU1234567", 7L);
        verify(containerTrackingService, never()).searchByContainerNumber(eq("MSCU1234567"), eq(999L));
    }

    private static String createToken(String role, Long clientId) {
        SecretKey key = Keys.hmacShaKeyFor(JWT_SECRET.getBytes(StandardCharsets.UTF_8));
        return Jwts.builder()
                .subject("integration-user")
                .claim("role", role)
                .claim("clientId", clientId)
                .issuedAt(new Date())
                .expiration(Date.from(Instant.now().plusSeconds(3600)))
                .signWith(key)
                .compact();
    }
}
