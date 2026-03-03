# Build stage
FROM maven:3.9-eclipse-temurin-17-alpine AS builder
WORKDIR /build

COPY pom.xml .
COPY api-gateway/pom.xml api-gateway/
COPY service-discovery/pom.xml service-discovery/
COPY auth-service/pom.xml auth-service/
COPY operations-service/pom.xml operations-service/
COPY planning-service/pom.xml planning-service/
COPY analytics-service/pom.xml analytics-service/

RUN mvn -f pom.xml dependency:go-offline -pl api-gateway -am -B || true

COPY api-gateway/src api-gateway/src

RUN mvn -f pom.xml package -pl api-gateway -am -DskipTests -B

# Run stage
FROM eclipse-temurin:17-jre-alpine
RUN apk add --no-cache wget
WORKDIR /app

RUN adduser -D -u 1000 appuser
USER appuser

COPY --from=builder /build/api-gateway/target/api-gateway-1.0.0-SNAPSHOT.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
