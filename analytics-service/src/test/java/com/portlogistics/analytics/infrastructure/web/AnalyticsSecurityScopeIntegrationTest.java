package com.portlogistics.analytics.infrastructure.web;

import com.portlogistics.analytics.application.dto.AverageDwellTimeKpi;
import com.portlogistics.analytics.application.dto.ContainersInsideKpi;
import com.portlogistics.analytics.application.dto.DashboardKpis;
import com.portlogistics.analytics.application.dto.YardOccupancyKpi;
import com.portlogistics.analytics.application.service.KpiService;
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
import java.util.List;

import static org.mockito.Mockito.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AnalyticsSecurityScopeIntegrationTest {

    private static final String JWT_SECRET = "port-logistics-jwt-secret-change-in-production-min-256-bits";
    private MockMvc mockMvc;
    private KpiService kpiService;

    @BeforeEach
    void setUp() {
        kpiService = mock(KpiService.class);
        DashboardController controller = new DashboardController(kpiService);
        JwtIdentityFilter jwtIdentityFilter = new JwtIdentityFilter(JWT_SECRET);

        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new AnalyticsExceptionHandler())
                .addFilters(jwtIdentityFilter)
                .build();
    }

    @Test
    void rejectsDashboardCallWithoutAuthorization() throws Exception {
        mockMvc.perform(get("/dashboard"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void ignoresForgedClientHeaderAndUsesClientIdFromJwt() throws Exception {
        DashboardKpis response = new DashboardKpis(
                new ContainersInsideKpi(0, 0),
                new YardOccupancyKpi(0, 0, 0.0),
                new AverageDwellTimeKpi(0.0, 0),
                List.of(),
                List.of(),
                "NO_DATA",
                "No operational data available for selected scope."
        );
        when(kpiService.getDashboard(30, 7L)).thenReturn(response);

        mockMvc.perform(get("/dashboard")
                        .param("days", "30")
                        .header(AUTHORIZATION, "Bearer " + createToken("CLIENT", 7L))
                        .header("X-Client-Id", "999"))
                .andExpect(status().isOk());

        verify(kpiService).getDashboard(30, 7L);
        verify(kpiService, never()).getDashboard(eq(30), eq(999L));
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
