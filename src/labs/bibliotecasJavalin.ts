/**
 * O Javalin 6.7.0 e o Jackson 2.18.3, como o simulador de Java os lê: as
 * assinaturas, em Java, com os corpos `native` em `javalinSimulado.ts`.
 *
 * É a decisão de `bibliotecasJava.ts` e das bibliotecas do ASP.NET: o
 * analisador confere o programa contra estas declarações como conferiria
 * contra o jar de verdade, então o método que não existe, o parâmetro do tipo
 * errado e a exceção verificada que ninguém tratou saem com a mensagem do
 * `javac`, e não com uma frase nossa.
 *
 * Só está aqui o pedaço que a CC-BE006 usa. O que falta é recusado como
 * limite do simulador, e não como erro do programa: o `javac` acharia.
 */

export const VERSAO_DO_JAVALIN = '6.7.0';
export const VERSAO_DO_JACKSON = '2.18.3';
export const VERSAO_DO_SLF4J = '2.0.17';
export const VERSAO_DO_JUNIT = '5.12.2';

export const BIBLIOTECA_DO_JAVALIN: Record<string, string> = {
  'io.javalin': `package io.javalin;

import io.javalin.http.Handler;
import io.javalin.http.ExceptionHandler;

public class Javalin {
    Javalin() {}
    public static native Javalin create();
    public native Javalin get(String path, Handler handler);
    public native Javalin post(String path, Handler handler);
    public native Javalin put(String path, Handler handler);
    public native Javalin patch(String path, Handler handler);
    public native Javalin delete(String path, Handler handler);
    public native Javalin before(Handler handler);
    public native Javalin before(String path, Handler handler);
    public native Javalin after(Handler handler);
    public native Javalin after(String path, Handler handler);
    public native <T extends Exception> Javalin exception(Class<T> exceptionClass, ExceptionHandler<? super T> exceptionHandler);
    public native Javalin error(int status, Handler handler);
    public native Javalin start(int port);
    public native Javalin start();
    public native Javalin stop();
    public native int port();
}
`,

  'io.javalin.http': `package io.javalin.http;

@FunctionalInterface
public interface Handler {
    void handle(Context ctx) throws Exception;
}

@FunctionalInterface
public interface ExceptionHandler<T extends Exception> {
    void handle(T exception, Context ctx);
}

public enum HandlerType {
    GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS, BEFORE, AFTER;
}

public enum HttpStatus {
    OK, CREATED, NO_CONTENT, BAD_REQUEST, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, CONFLICT, INTERNAL_SERVER_ERROR, SERVICE_UNAVAILABLE;
    public native int getCode();
    public native String getMessage();
}

public interface Context {
    String body();
    <T> T bodyAsClass(Class<T> clazz);
    String pathParam(String key);
    <T> io.javalin.validation.Validator<T> pathParamAsClass(String key, Class<T> clazz);
    String queryParam(String key);
    String header(String header);
    Context header(String name, String value);
    HandlerType method();
    String path();
    String url();
    String contentType();
    Context status(int status);
    Context status(HttpStatus status);
    HttpStatus status();
    int statusCode();
    Context result(String resultString);
    String result();
    Context json(Object obj);
}

public class HttpResponseException extends RuntimeException {
    public HttpResponseException(int status, String message) { super(message); }
    public HttpResponseException(int status) { super(""); }
    public native int getStatus();
}

public class BadRequestResponse extends HttpResponseException {
    public BadRequestResponse() { super(400, "Bad Request"); }
    public BadRequestResponse(String message) { super(400, message); }
}

public class UnauthorizedResponse extends HttpResponseException {
    public UnauthorizedResponse() { super(401, "Unauthorized"); }
    public UnauthorizedResponse(String message) { super(401, message); }
}

public class ForbiddenResponse extends HttpResponseException {
    public ForbiddenResponse() { super(403, "Forbidden"); }
    public ForbiddenResponse(String message) { super(403, message); }
}

public class NotFoundResponse extends HttpResponseException {
    public NotFoundResponse() { super(404, "Not Found"); }
    public NotFoundResponse(String message) { super(404, message); }
}

public class ConflictResponse extends HttpResponseException {
    public ConflictResponse() { super(409, "Conflict"); }
    public ConflictResponse(String message) { super(409, message); }
}

public class InternalServerErrorResponse extends HttpResponseException {
    public InternalServerErrorResponse() { super(500, "Server Error"); }
    public InternalServerErrorResponse(String message) { super(500, message); }
}

public class ServiceUnavailableResponse extends HttpResponseException {
    public ServiceUnavailableResponse() { super(503, "Service Unavailable"); }
    public ServiceUnavailableResponse(String message) { super(503, message); }
}

/** O Context de verdade é uma interface; quem o implementa é o JavalinServletContext. */
public class JavalinServletContext implements Context {
    JavalinServletContext() {}
    public native String body();
    public native <T> T bodyAsClass(Class<T> clazz);
    public native String pathParam(String key);
    public native <T> io.javalin.validation.Validator<T> pathParamAsClass(String key, Class<T> clazz);
    public native String queryParam(String key);
    public native String header(String header);
    public native Context header(String name, String value);
    public native HandlerType method();
    public native String path();
    public native String url();
    public native String contentType();
    public native Context status(int status);
    public native Context status(HttpStatus status);
    public native HttpStatus status();
    public native int statusCode();
    public native Context result(String resultString);
    public native String result();
    public native Context json(Object obj);
}
`,

  'io.javalin.util': `package io.javalin.util;

public class JavalinException extends RuntimeException {
    public JavalinException(String message) { super(message); }
}

public class JavalinBindException extends JavalinException {
    public JavalinBindException(String message) { super(message); }
}
`,

  'io.javalin.validation': `package io.javalin.validation;

public class Validator<T> {
    Validator() {}
    public native T get();
    public native T getOrDefault(T defaultValue);
}

public class ValidationException extends RuntimeException {
    ValidationException() { super(""); }
}
`,
};

export const BIBLIOTECA_DO_JACKSON: Record<string, string> = {
  'com.fasterxml.jackson.core': `package com.fasterxml.jackson.core;

public abstract class JacksonException extends java.io.IOException {
    protected JacksonException(String msg) { super(msg); }
}

public class JsonProcessingException extends JacksonException {
    protected JsonProcessingException(String msg) { super(msg); }
}

public class JsonParseException extends JsonProcessingException {
    public JsonParseException(String msg) { super(msg); }
}
`,

  'com.fasterxml.jackson.core.io': `package com.fasterxml.jackson.core.io;

public class JsonEOFException extends com.fasterxml.jackson.core.JsonParseException {
    public JsonEOFException(String msg) { super(msg); }
}
`,

  'com.fasterxml.jackson.databind': `package com.fasterxml.jackson.databind;

import com.fasterxml.jackson.core.JsonProcessingException;

public class DatabindException extends JsonProcessingException {
    protected DatabindException(String msg) { super(msg); }
}

public class JsonMappingException extends DatabindException {
    public JsonMappingException(String msg) { super(msg); }
}

public class ObjectMapper {
    public ObjectMapper() {}
    public native JsonNode readTree(String content) throws JsonProcessingException;
    public native <T> T readValue(String content, Class<T> valueType) throws JsonProcessingException;
    public native String writeValueAsString(Object value) throws JsonProcessingException;
}

public abstract class JsonNode implements Iterable<JsonNode> {
    protected JsonNode() {}
    public native JsonNode get(String fieldName);
    public native JsonNode get(int index);
    public native JsonNode path(String fieldName);
    public native boolean has(String fieldName);
    public native int size();
    public native boolean isEmpty();
    public native boolean isObject();
    public native boolean isArray();
    public native boolean isTextual();
    public native boolean isNumber();
    public native boolean isInt();
    public native boolean isIntegralNumber();
    public native boolean isBoolean();
    public native boolean isNull();
    public native boolean isMissingNode();
    public native String asText();
    public native String asText(String defaultValue);
    public native int asInt();
    public native int asInt(int defaultValue);
    public native String textValue();
    public native int intValue();
    public native boolean booleanValue();
    public native java.util.Iterator<JsonNode> iterator();
    public native String toString();
    public native boolean equals(Object o);
    public native int hashCode();
}
`,

  'com.fasterxml.jackson.databind.exc': `package com.fasterxml.jackson.databind.exc;

import com.fasterxml.jackson.databind.JsonMappingException;

public class MismatchedInputException extends JsonMappingException {
    protected MismatchedInputException(String msg) { super(msg); }
}

public class InvalidFormatException extends MismatchedInputException {
    public InvalidFormatException(String msg) { super(msg); }
}

public class UnrecognizedPropertyException extends MismatchedInputException {
    public UnrecognizedPropertyException(String msg) { super(msg); }
}
`,

  'com.fasterxml.jackson.databind.node': `package com.fasterxml.jackson.databind.node;

import com.fasterxml.jackson.databind.JsonNode;

public class ObjectNode extends JsonNode { ObjectNode() {} }
public class ArrayNode extends JsonNode { ArrayNode() {} }
public class TextNode extends JsonNode { TextNode() {} }
public class IntNode extends JsonNode { IntNode() {} }
public class LongNode extends JsonNode { LongNode() {} }
public class DoubleNode extends JsonNode { DoubleNode() {} }
public class BooleanNode extends JsonNode { BooleanNode() {} }
public class NullNode extends JsonNode { NullNode() {} }
public class MissingNode extends JsonNode { MissingNode() {} }
`,
};

/**
 * O JUnit 5.12.2, o que o `junit-jupiter` traz no escopo de teste: as
 * anotações, as asserções com as mensagens da opentest4j e o `assertThrows`.
 * Quem acha e roda os testes é `junitSimulado.ts`, pelo `mvn test`.
 */
export const BIBLIOTECA_DO_JUNIT: Record<string, string> = {
  'org.opentest4j': `package org.opentest4j;

public class AssertionFailedError extends AssertionError {
    public AssertionFailedError(String message) { super(message); }
}
`,

  'org.junit.jupiter.api.function': `package org.junit.jupiter.api.function;

@FunctionalInterface
public interface Executable {
    void execute() throws Throwable;
}
`,

  'org.junit.jupiter.api': `package org.junit.jupiter.api;

import org.junit.jupiter.api.function.Executable;

public @interface Test {}
public @interface BeforeEach {}
public @interface AfterEach {}
public @interface DisplayName {}

public class Assertions {
    Assertions() {}
    public static native void assertTrue(boolean condition);
    public static native void assertTrue(boolean condition, String message);
    public static native void assertFalse(boolean condition);
    public static native void assertFalse(boolean condition, String message);
    public static native void assertEquals(int expected, int actual);
    public static native void assertEquals(int expected, int actual, String message);
    public static native void assertEquals(long expected, long actual);
    public static native void assertEquals(double expected, double actual);
    public static native void assertEquals(Object expected, Object actual);
    public static native void assertEquals(Object expected, Object actual, String message);
    public static native void assertNotEquals(Object unexpected, Object actual);
    public static native void assertNull(Object actual);
    public static native void assertNull(Object actual, String message);
    public static native void assertNotNull(Object actual);
    public static native void assertNotNull(Object actual, String message);
    public static native <T extends Throwable> T assertThrows(Class<T> expectedType, Executable executable);
    public static native void fail(String message);
}
`,
};
