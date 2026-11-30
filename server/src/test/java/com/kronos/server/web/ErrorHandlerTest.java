package com.kronos.server.web;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.jdbc.CannotGetJdbcConnectionException;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * A interface decide o que fazer pelo status: 400 é "pedido errado" e 5xx é
 * "servidor fora do ar" (mostra a cópia local do plano e guarda as séries para
 * enviar depois). Um banco indisponível não pode parecer erro de quem pediu.
 */
class ErrorHandlerTest {

    private final ErrorHandler handler = new ErrorHandler();

    @Test
    void dadoRecusadoPeloBancoEErroDoPedido() {
        assertEquals(400, handler.database(new DataIntegrityViolationException("duplicado")).getStatusCode().value());
    }

    @Test
    void bancoForaDoArEServicoIndisponivel() {
        assertEquals(503, handler.database(new CannotGetJdbcConnectionException("sem conexão")).getStatusCode().value());
        assertEquals(503, handler.database(new QueryTimeoutException("demorou demais")).getStatusCode().value());
    }
}
