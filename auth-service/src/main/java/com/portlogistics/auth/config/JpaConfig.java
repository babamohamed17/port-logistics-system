package com.portlogistics.auth.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.transaction.annotation.EnableTransactionManagement;

/**
 * JPA and persistence configuration.
 * Entity scanning is driven by application.yml and package structure.
 */
@Configuration
@EnableTransactionManagement
@EnableJpaRepositories(basePackages = "com.portlogistics.auth.infrastructure.persistence")
@EnableJpaAuditing
public class JpaConfig {
}
