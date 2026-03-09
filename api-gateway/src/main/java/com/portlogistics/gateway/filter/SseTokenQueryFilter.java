package com.portlogistics.gateway.filter;

import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/**
 * For SSE endpoint, EventSource in the browser cannot send Authorization header.
 * This filter adds Authorization: Bearer &lt;token&gt; from query param "token" when path is /api/operations/events/stream.
 * Must run before JwtValidationGlobalFilter (order -200).
 */
@Component
public class SseTokenQueryFilter implements GlobalFilter, Ordered {

    private static final String SSE_EVENTS_PATH = "/api/operations/events/stream";
    private static final String TOKEN_QUERY = "token";

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String path = exchange.getRequest().getPath().value();
        if (!SSE_EVENTS_PATH.equals(path)) {
            return chain.filter(exchange);
        }
        String token = exchange.getRequest().getQueryParams().getFirst(TOKEN_QUERY);
        if (token == null || token.isBlank()) {
            return chain.filter(exchange);
        }
        ServerWebExchange mutated = exchange.mutate()
                .request(r -> r.header(HttpHeaders.AUTHORIZATION, "Bearer " + token.trim()))
                .build();
        return chain.filter(mutated);
    }

    @Override
    public int getOrder() {
        return -200;
    }
}
