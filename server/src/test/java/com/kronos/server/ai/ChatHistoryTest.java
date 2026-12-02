package com.kronos.server.ai;

import com.kronos.server.ApiTestBase;
import org.junit.jupiter.api.Test;

import java.util.LinkedHashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Histórico de conversas com o Kronos IA: guardado no servidor e visível só para o dono. */
class ChatHistoryTest extends ApiTestBase {

    private Map<String, Object> message(String conversationId, String role, String text) {
        Map<String, Object> values = new LinkedHashMap<>();
        values.put("conversation_id", conversationId);
        values.put("role", role);
        values.put("text", text);
        return values;
    }

    @Test
    void conversaEMensagensFicamGuardadas() {
        User ana = newUser("Ana");
        String conversa = (String) insert(ana, "ai_conversations", Map.of("title", "Treino de pernas")).get("id");
        insert(ana, "ai_messages", message(conversa, "user", "Monte um treino de pernas"));
        Map<String, Object> resposta = message(conversa, "assistant", "");
        resposta.put("workout_card", "{\"dayName\":\"Quarta\",\"focus\":\"Pernas\",\"exercises\":[]}");
        insert(ana, "ai_messages", resposta);

        assertEquals("Treino de pernas", select(ana, "ai_conversations", "title").rows().get(0).get("title"));
        assertEquals(2, select(ana, "ai_messages", "role, text, workout_card", "conversation_id", "eq", conversa).rows().size());
    }

    @Test
    void historicoSoApareceParaODono() {
        User ana = newUser("Ana");
        User bruno = newUser("Bruno");
        String conversa = (String) insert(ana, "ai_conversations", Map.of("title", "Dieta")).get("id");
        insert(ana, "ai_messages", message(conversa, "user", "Quanto de proteína?"));

        assertEquals(0, select(bruno, "ai_conversations", "id").rows().size());
        assertEquals(0, select(bruno, "ai_messages", "id", "conversation_id", "eq", conversa).rows().size());

        // Bruno tenta apagar a conversa da Ana: nada acontece
        post("/query", bruno.token, filter(query("ai_conversations", "delete"), "id", "eq", conversa));
        assertEquals(1, select(ana, "ai_conversations", "id").rows().size());
    }

    @Test
    void apagarAConversaApagaAsMensagens() {
        User ana = newUser("Ana");
        String conversa = (String) insert(ana, "ai_conversations", Map.of("title", "Ombros")).get("id");
        insert(ana, "ai_messages", message(conversa, "user", "Treino de ombros"));

        assertEquals(200, post("/query", ana.token, filter(query("ai_conversations", "delete"), "id", "eq", conversa)).status);
        assertEquals(0, select(ana, "ai_messages", "id").rows().size());
    }
}
