package com.portlogistics.operations.application.service;

import com.portlogistics.operations.application.dto.PredictEtaRequestDto;
import com.portlogistics.operations.application.dto.PredictEtaResponseDto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.ExpectedCount;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class EtaPredictionServiceTest {

    private RestTemplate restTemplate;
    private MockRestServiceServer mockServer;
    private EtaPredictionService service;

    @BeforeEach
    void setUp() {
        restTemplate = new RestTemplate();
        mockServer = MockRestServiceServer.bindTo(restTemplate).build();
        service = new EtaPredictionService(restTemplate, "http://localhost:8090");
    }

    @Test
    void predict_mapsSnakeCaseResponseFromAiService() {
        mockServer
                .expect(ExpectedCount.once(), requestTo("http://localhost:8090/predict-eta"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(
                        withSuccess(
                                "{\"eta_predicted\":43.33,\"confidence_score\":0.9053}",
                                MediaType.APPLICATION_JSON));

        PredictEtaRequestDto req = new PredictEtaRequestDto();
        req.setDistance(1200.0);
        req.setSpeed(30.0);
        req.setWeather("calm");
        req.setTraffic("medium");

        PredictEtaResponseDto out = service.predict(req);

        assertThat(out.getEtaPredicted()).isEqualTo(43.33);
        assertThat(out.getConfidenceScore()).isEqualTo(0.9053);
        mockServer.verify();
    }
}
