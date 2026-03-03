package com.portlogistics.operations.domain;

/**
 * Thrown when an operation cannot be performed due to invalid state or constraints.
 * Maps to 409 Conflict or 400 Bad Request in the API.
 */
public class InvalidOperationException extends RuntimeException {

    public InvalidOperationException(String message) {
        super(message);
    }

    public InvalidOperationException(String message, Throwable cause) {
        super(message, cause);
    }
}
