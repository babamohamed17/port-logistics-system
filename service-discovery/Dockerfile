# Build stage
FROM maven:3.9-eclipse-temurin-17-alpine AS builder
WORKDIR /build

# Copy parent POM and all module POMs (Maven reactor requires all modules to exist)
COPY pom.xml .
COPY service-discovery/pom.xml service-discovery/
COPY api-gateway/pom.xml api-gateway/
COPY auth-service/pom.xml auth-service/
COPY operations-service/pom.xml operations-service/
COPY planning-service/pom.xml planning-service/
COPY analytics-service/pom.xml analytics-service/

# Resolve dependencies (no build yet)
RUN mvn -f pom.xml dependency:go-offline -pl service-discovery -am -B || true

# Copy source
COPY service-discovery/src service-discovery/src

# Package (skip tests for faster image build)
RUN mvn -f pom.xml package -pl service-discovery -am -DskipTests -B

# Run stage
FROM eclipse-temurin:17-jre-alpine
RUN apk add --no-cache wget
WORKDIR /app

RUN adduser -D -u 1000 appuser
USER appuser

# Copy only the Spring Boot executable JAR (not original-*.jar which has no Main-Class)
COPY --from=builder /build/service-discovery/target/service-discovery-1.0.0-SNAPSHOT.jar app.jar

EXPOSE 8761

ENTRYPOINT ["java", "-jar", "app.jar"]
