package com.portlogistics.planning.infrastructure.web;

import com.portlogistics.planning.application.dto.VesselScheduleRequest;
import com.portlogistics.planning.application.dto.VesselScheduleResponse;
import com.portlogistics.planning.application.service.VesselScheduleService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.List;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PlanningSecurityScopeIntegrationTest {

    private static final String JWT_SECRET = "port-logistics-jwt-secret-change-in-production-min-256-bits";
    private MockMvc mockMvc;
    private VesselScheduleService vesselScheduleService;

    @BeforeEach
    void setUp() {
        vesselScheduleService = mock(VesselScheduleService.class);
        VesselScheduleController controller = new VesselScheduleController(vesselScheduleService);
        JwtIdentityFilter jwtIdentityFilter = new JwtIdentityFilter(JWT_SECRET);

        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new PlanningExceptionHandler())
                .addFilters(jwtIdentityFilter)
                .build();
    }

    @Test
    void rejectsListWithoutAuthorization() throws Exception {
        mockMvc.perform(get("/vessel-schedules"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void rejectsClientRoleForPlanningEndpoints() throws Exception {
        mockMvc.perform(get("/vessel-schedules")
                        .header(AUTHORIZATION, "Bearer " + createToken("CLIENT", 7L)))
                .andExpect(status().isForbidden());
    }

    @Test
    void allowsAgentRoleForPlanningEndpoints() throws Exception {
        when(vesselScheduleService.listSchedules()).thenReturn(List.of());

        mockMvc.perform(get("/vessel-schedules")
                        .header(AUTHORIZATION, "Bearer " + createToken("AGENT", null)))
                .andExpect(status().isOk());

        verify(vesselScheduleService).listSchedules();
    }

    @Test
    void createScheduleAllowedForAdmin() throws Exception {
        VesselScheduleResponse response = new VesselScheduleResponse();
        response.setId(1L);
        when(vesselScheduleService.createSchedule(org.mockito.ArgumentMatchers.any(VesselScheduleRequest.class)))
                .thenReturn(response);

        mockMvc.perform(post("/vessel-schedules")
                        .header(AUTHORIZATION, "Bearer " + createToken("ADMIN", null))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "vesselName":"MSC TEST",
                                  "imoNumber":"IMO-1",
                                  "voyageNumber":"VOY-1",
                                  "plannedArrival":"2026-04-15T10:00:00Z",
                                  "plannedDeparture":"2026-04-16T10:00:00Z",
                                  "teuCapacity":200,
                                  "berthId":"B1",
                                  "distanceKm":1200,
                                  "speedKmh":30,
                                  "weather":"calm",
                                  "traffic":"medium"
                                }
                                """))
                .andExpect(status().isCreated());
    }

    private static String createToken(String role, Long clientId) {
        SecretKey key = Keys.hmacShaKeyFor(JWT_SECRET.getBytes(StandardCharsets.UTF_8));
        var builder = Jwts.builder()
                .subject("planning-user")
                .claim("role", role)
                .issuedAt(new Date())
                .expiration(Date.from(Instant.now().plusSeconds(3600)))
                .signWith(key);
        if (clientId != null) {
            builder.claim("clientId", clientId);
        }
        return builder.compact();
    }
}
