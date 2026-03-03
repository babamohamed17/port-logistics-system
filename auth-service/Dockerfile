# Build stage
FROM maven:3.9-eclipse-temurin-17-alpine AS builder
WORKDIR /build

COPY pom.xml .
COPY service-discovery/pom.xml service-discovery/
COPY api-gateway/pom.xml api-gateway/
COPY auth-service/pom.xml auth-service/
COPY operations-service/pom.xml operations-service/
COPY planning-service/pom.xml planning-service/
COPY analytics-service/pom.xml analytics-service/

RUN mvn -f pom.xml dependency:go-offline -pl auth-service -am -B || true

COPY auth-service/src auth-service/src

RUN mvn -f pom.xml package -pl auth-service -am -DskipTests -B

# Run stage
FROM eclipse-temurin:17-jre-alpine
RUN apk add --no-cache wget
WORKDIR /app

RUN adduser -D -u 1000 appuser
USER appuser

COPY --from=builder /build/auth-service/target/auth-service-1.0.0-SNAPSHOT.jar app.jar

EXPOSE 8081

ENTRYPOINT ["java", "-jar", "app.jar"]
