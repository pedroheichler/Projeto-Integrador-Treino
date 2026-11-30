package com.kronos.app.backend;

import android.content.ContentValues;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Funções do servidor (RPCs), chamadas pelo frontend em /api/rpc/{nome}.
 * Cada uma faz várias operações de uma vez, dentro de uma transação.
 */
public class RpcService {

    private static final String[] WEEK_DAYS = {
        "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"
    };

    /** Rotina alimentar criada na primeira vez que o usuário abre a Dieta */
    private static final String[][] DEFAULT_SLOTS = {
        {"Café da manhã", "07:00"},
        {"Lanche da manhã", "10:00"},
        {"Almoço", "12:30"},
        {"Lanche da tarde", "16:00"},
        {"Jantar", "19:30"},
        {"Ceia", "22:00"},
    };

    private static final String SLOT_COLUMNS =
        "id, name, position, time_hint, kcal_goal, protein_goal, carbs_goal, fat_goal";
    private static final String MEAL_COLUMNS = "id, name, calories, protein, carbs, fat, slot_id";

    private final Database database;
    private final SecureRandom random = new SecureRandom();

    public RpcService(Database database) {
        this.database = database;
    }

    public Object call(String name, String userId, JSONObject args) throws ApiException, JSONException {
        switch (name) {
            case "create_squad":
                return createSquad(userId, args.optString("p_name", "Meu Treino"), args.optBoolean("p_personal"));
            case "join_squad_by_code":
                return joinSquadByCode(userId, args.optString("p_code"));
            case "finish_workout_session":
                return finishWorkoutSession(userId, args.optString("p_session_id"));
            case "regenerate_invite_code":
                return regenerateInviteCode(userId, args.optString("p_squad_id"));
            case "revoke_invite_code":
                return revokeInviteCode(userId, args.optString("p_squad_id"));
            case "remove_squad_member":
                return removeSquadMember(userId, args.optString("p_squad_id"), args.optString("p_user_id"));
            case "completed_training_days":
                return completedTrainingDays(userId, args.optJSONArray("p_user_ids"), args.optString("p_from"),
                    tzOffsetMinutes(args.opt("p_tz_offset_minutes")));
            case "exercise_personal_records":
                return personalRecords(userId);
            case "ensure_meal_routine":
                return ensureMealRoutine(userId);
            case "save_meal_routine":
                return saveMealRoutine(userId, args.optJSONArray("p_slots"));
            case "increment_favorite_use":
                write(db -> db.execSQL(
                    "UPDATE favorite_meals SET times_used = times_used + 1 WHERE id = ? AND user_id = ?",
                    new Object[]{args.optString("p_id"), userId}));
                return JSONObject.NULL;
            case "copy_meals_from":
                return copyMealsFrom(userId, args.optString("p_from"), args.optString("p_to"));
            case "diet_daily_totals":
                return query(
                    "SELECT date, COALESCE(SUM(calories), 0) AS kcal, COALESCE(SUM(protein), 0) AS protein " +
                    "FROM meals WHERE user_id = ? AND date BETWEEN ? AND ? GROUP BY date ORDER BY date",
                    userId, args.optString("p_from"), args.optString("p_to"));
            default:
                throw new ApiException(404, "Função não encontrada: " + name);
        }
    }

    // ── Squads ────────────────────────────────────────────────────────────

    /** Cria o squad (ou o espaço pessoal) com o criador como admin e os 7 dias da semana. */
    private String createSquad(String userId, String name, boolean personal) throws ApiException {
        String squadId = Rows.newId();
        write(db -> {
            ContentValues squad = new ContentValues();
            squad.put("id", squadId);
            squad.put("name", name.trim().isEmpty() ? "Meu Treino" : name.trim());
            squad.put("icon", "");
            squad.put("invite_code", uniqueInviteCode(db));
            squad.put("is_personal", personal ? 1 : 0);
            squad.put("created_by", userId);
            db.insertOrThrow("squads", null, squad);

            ContentValues member = new ContentValues();
            member.put("id", Rows.newId());
            member.put("squad_id", squadId);
            member.put("user_id", userId);
            member.put("role", "admin");
            db.insertOrThrow("squad_members", null, member);

            for (int i = 0; i < WEEK_DAYS.length; i++) {
                ContentValues day = new ContentValues();
                day.put("id", Rows.newId());
                day.put("squad_id", squadId);
                day.put("name", WEEK_DAYS[i]);
                day.put("focus", "");
                day.put("day_order", i);
                db.insertOrThrow("workout_days", null, day);
            }
        });
        return squadId;
    }

    private String joinSquadByCode(String userId, String code) throws ApiException {
        String normalized = code.trim().toUpperCase();
        if (normalized.isEmpty()) throw new ApiException(400, "codigo_invalido", "codigo_invalido");
        SQLiteDatabase db = database.getReadableDatabase();

        String squadId;
        try (Cursor c = db.rawQuery(
                "SELECT id FROM squads WHERE invite_code = ? AND is_personal = 0", new String[]{normalized})) {
            if (!c.moveToFirst()) throw new ApiException(400, "codigo_invalido", "codigo_invalido");
            squadId = c.getString(0);
        }

        write(w -> {
            // Squad que ficou sem admin (todos saíram): quem volta assume como admin
            boolean hasAdmin;
            try (Cursor c = w.rawQuery(
                    "SELECT 1 FROM squad_members WHERE squad_id = ? AND role = 'admin' LIMIT 1",
                    new String[]{squadId})) {
                hasAdmin = c.moveToFirst();
            }
            w.execSQL(
                "INSERT OR IGNORE INTO squad_members (id, squad_id, user_id, role) VALUES (?, ?, ?, ?)",
                new Object[]{Rows.newId(), squadId, userId, hasAdmin ? "member" : "admin"});
        });
        return squadId;
    }

    /** RN04: só o admin do squad gera um código de convite novo (o antigo deixa de valer). */
    private String regenerateInviteCode(String userId, String squadId) throws ApiException {
        requireAdmin(userId, squadId);
        String[] code = new String[1];
        write(db -> {
            code[0] = uniqueInviteCode(db);
            db.execSQL("UPDATE squads SET invite_code = ? WHERE id = ?", new Object[]{code[0], squadId});
        });
        return code[0];
    }

    /** RN04: só o admin revoga o código; sem código ninguém novo entra no squad. */
    private Object revokeInviteCode(String userId, String squadId) throws ApiException {
        requireAdmin(userId, squadId);
        write(db -> db.execSQL("UPDATE squads SET invite_code = NULL WHERE id = ?", new Object[]{squadId}));
        return JSONObject.NULL;
    }

    /** RN04: só o admin remove membros. Ele mesmo sai pelo "Sair do squad". */
    private Object removeSquadMember(String userId, String squadId, String memberId) throws ApiException {
        requireAdmin(userId, squadId);
        if (memberId.equals(userId)) {
            throw new ApiException(400, "O admin não pode remover a si mesmo.", "admin_nao_removivel");
        }
        write(db -> db.execSQL(
            "DELETE FROM squad_members WHERE squad_id = ? AND user_id = ?", new Object[]{squadId, memberId}));
        return JSONObject.NULL;
    }

    private void requireAdmin(String userId, String squadId) throws ApiException {
        try (Cursor c = database.getReadableDatabase().rawQuery(
                "SELECT role FROM squad_members WHERE squad_id = ? AND user_id = ?",
                new String[]{squadId, userId})) {
            if (!c.moveToFirst() || !"admin".equals(c.getString(0))) {
                throw new ApiException(403, "Só o administrador do squad pode fazer isso.", "apenas_admin");
            }
        }
    }

    private String uniqueInviteCode(SQLiteDatabase db) {
        // Sem 0/O e 1/I para não confundir ao digitar
        String alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        while (true) {
            StringBuilder code = new StringBuilder();
            for (int i = 0; i < 6; i++) code.append(alphabet.charAt(random.nextInt(alphabet.length())));
            try (Cursor c = db.rawQuery("SELECT 1 FROM squads WHERE invite_code = ?", new String[]{code.toString()})) {
                if (!c.moveToFirst()) return code.toString();
            }
        }
    }

    // ── Sequência e recordes ──────────────────────────────────────────────

    /** Maior diferença possível para o UTC: de -12h a +14h */
    private static final int MAX_TZ_OFFSET_MINUTES = 14 * 60;

    /**
     * Minutos a somar ao UTC para chegar na hora local do usuário (-180 em
     * Brasília). Sem o argumento, ou com um valor inválido, vale 0 (UTC).
     */
    static int tzOffsetMinutes(Object raw) {
        if (!(raw instanceof Number)) return 0;
        double minutes = ((Number) raw).doubleValue();
        if (Double.isNaN(minutes) || Double.isInfinite(minutes)) return 0;
        return (int) Math.max(-MAX_TZ_OFFSET_MINUTES, Math.min(MAX_TZ_OFFSET_MINUTES, minutes));
    }

    /**
     * RN01: dias em que o treino foi concluído por inteiro. Um dia só conta
     * quando todos os exercícios que faziam parte do treino naquela data
     * estão marcados como concluídos.
     *
     * Um exercício faz parte do treino na data d quando foi criado até d e
     * não tinha sido arquivado até d (deleted_at). As duas datas são lidas na
     * hora local do usuário: created_at e deleted_at ficam em UTC, e sem o
     * ajuste um exercício criado às 21h30 em Brasília contaria só no dia seguinte.
     *
     * Devolve os dias do próprio usuário e de quem divide um squad com ele.
     */
    private JSONArray completedTrainingDays(String userId, JSONArray userIds, String from, int tzOffsetMinutes)
            throws JSONException {
        Set<String> allowed = new HashSet<>();
        allowed.add(userId);
        try (Cursor c = database.getReadableDatabase().rawQuery(
                "SELECT DISTINCT other.user_id FROM squad_members mine " +
                "JOIN squad_members other ON other.squad_id = mine.squad_id WHERE mine.user_id = ?",
                new String[]{userId})) {
            while (c.moveToNext()) allowed.add(c.getString(0));
        }

        List<String> args = new ArrayList<>();
        if (userIds == null || userIds.length() == 0) {
            args.add(userId);
        } else {
            for (int i = 0; i < userIds.length(); i++) {
                String id = userIds.optString(i);
                if (allowed.contains(id) && !args.contains(id)) args.add(id);
            }
        }
        if (args.isEmpty()) return new JSONArray();

        String users = Rows.placeholders(args.size());
        args.add(from == null || from.isEmpty() ? "0000-01-01" : from);

        // Modificador do SQLite que leva o horário UTC para a hora local, ex: "-180 minutes"
        String toLocal = (tzOffsetMinutes < 0 ? "" : "+") + tzOffsetMinutes + " minutes";
        for (int i = 0; i < 3; i++) args.add(toLocal);

        // Conta a conclusão de todo exercício que ainda não tinha sido
        // arquivado naquela data. O total exigido é o de exercícios do mesmo
        // dia de treino que faziam parte dele naquela data (já criados e
        // ainda não arquivados).
        return query(
            "SELECT DISTINCT p.user_id, p.date FROM exercise_progress p " +
            "JOIN exercises e ON e.id = p.exercise_id " +
            "WHERE p.completed = 1 AND p.user_id IN (" + users + ") AND p.date >= ? " +
            "AND " + notArchivedOn("e") + " " +
            "GROUP BY p.user_id, p.date, e.workout_day_id " +
            "HAVING COUNT(DISTINCT p.exercise_id) >= (" +
            "  SELECT COUNT(*) FROM exercises planned " +
            "  WHERE planned.workout_day_id = e.workout_day_id " +
            "  AND " + localDate("planned.created_at") + " <= p.date " +
            "  AND " + notArchivedOn("planned") + ")",
            args.toArray(new String[0]));
    }

    /**
     * Data local de um horário guardado em UTC, com um parâmetro (o
     * modificador de fuso). created_at e deleted_at são texto
     * "YYYY-MM-DDTHH:MM:SS.sssZ": os 19 primeiros caracteres são um horário
     * que o date() do SQLite entende em qualquer versão.
     */
    private static String localDate(String column) {
        return "date(substr(" + column + ", 1, 19), ?)";
    }

    /** "O exercício ainda não tinha sido arquivado em p.date", com um parâmetro (o modificador de fuso). */
    private static String notArchivedOn(String exercise) {
        return "(" + exercise + ".deleted_at IS NULL OR " + localDate(exercise + ".deleted_at") + " > p.date)";
    }

    /**
     * RN02: recorde de cada exercício = série concluída com a maior carga;
     * no empate de carga vale a que teve mais repetições.
     */
    private JSONArray personalRecords(String userId) throws JSONException {
        return query(
            "SELECT s.exercise_id, s.weight AS best_weight, MAX(s.reps) AS best_reps FROM set_logs s " +
            "WHERE s.user_id = ? AND s.done = 1 AND s.weight IS NOT NULL AND s.weight = (" +
            "  SELECT MAX(top.weight) FROM set_logs top " +
            "  WHERE top.user_id = s.user_id AND top.exercise_id = s.exercise_id " +
            "  AND top.done = 1 AND top.weight IS NOT NULL) " +
            "GROUP BY s.exercise_id, s.weight", userId);
    }

    // ── Sessão de treino ──────────────────────────────────────────────────

    /** Fecha a sessão e calcula o volume (peso × reps das séries feitas no dia). */
    private JSONObject finishWorkoutSession(String userId, String sessionId) throws ApiException, JSONException {
        SQLiteDatabase db = database.getReadableDatabase();
        String date;
        try (Cursor c = db.rawQuery(
                "SELECT date FROM workout_sessions WHERE id = ? AND user_id = ?", new String[]{sessionId, userId})) {
            if (!c.moveToFirst()) throw new ApiException(404, "Sessão não encontrada.");
            date = c.getString(0);
        }

        double volume;
        try (Cursor c = db.rawQuery(
                "SELECT COALESCE(SUM(weight * reps), 0) FROM set_logs " +
                "WHERE user_id = ? AND date = ? AND done = 1 AND weight IS NOT NULL AND reps IS NOT NULL",
                new String[]{userId, date})) {
            c.moveToFirst();
            volume = c.getDouble(0);
        }

        write(w -> w.execSQL(
            "UPDATE workout_sessions SET ended_at = ?, total_volume = ? WHERE id = ?",
            new Object[]{Rows.now(), volume, sessionId}));

        JSONObject out = new JSONObject();
        out.put("id", sessionId);
        out.put("total_volume", volume);
        return out;
    }

    // ── Dieta ─────────────────────────────────────────────────────────────

    private JSONArray ensureMealRoutine(String userId) throws ApiException, JSONException {
        write(db -> {
            try (Cursor c = db.rawQuery("SELECT 1 FROM meal_slots WHERE user_id = ? LIMIT 1", new String[]{userId})) {
                if (c.moveToFirst()) return;
            }
            for (int i = 0; i < DEFAULT_SLOTS.length; i++) {
                ContentValues slot = new ContentValues();
                slot.put("id", Rows.newId());
                slot.put("user_id", userId);
                slot.put("name", DEFAULT_SLOTS[i][0]);
                slot.put("time_hint", DEFAULT_SLOTS[i][1]);
                slot.put("position", i);
                db.insertOrThrow("meal_slots", null, slot);
            }
        });
        return slots(userId);
    }

    /** Grava a rotina inteira: cria as novas, atualiza as existentes e apaga as removidas. */
    private JSONArray saveMealRoutine(String userId, JSONArray slots) throws ApiException, JSONException {
        if (slots == null) throw new ApiException(400, "p_slots é obrigatório.");

        write(db -> {
            Set<String> existing = new HashSet<>();
            try (Cursor c = db.rawQuery("SELECT id FROM meal_slots WHERE user_id = ?", new String[]{userId})) {
                while (c.moveToNext()) existing.add(c.getString(0));
            }

            Set<String> kept = new HashSet<>();
            for (int i = 0; i < slots.length(); i++) {
                JSONObject slot = slots.getJSONObject(i);
                String id = slot.isNull("id") ? null : slot.optString("id");

                ContentValues values = new ContentValues();
                values.put("name", slot.optString("name"));
                values.put("position", slot.optInt("position", i));
                values.put("time_hint", slot.isNull("time_hint") ? "" : slot.optString("time_hint"));
                values.put("kcal_goal", slot.optDouble("kcal_goal", 0));
                values.put("protein_goal", slot.optDouble("protein_goal", 0));
                values.put("carbs_goal", slot.optDouble("carbs_goal", 0));
                values.put("fat_goal", slot.optDouble("fat_goal", 0));

                if (id != null && existing.contains(id)) {
                    db.update("meal_slots", values, "id = ?", new String[]{id});
                    kept.add(id);
                } else {
                    values.put("id", Rows.newId());
                    values.put("user_id", userId);
                    db.insertOrThrow("meal_slots", null, values);
                }
            }

            // Refeições das rotinas apagadas ficam "fora da rotina"
            for (String id : existing) {
                if (kept.contains(id)) continue;
                db.execSQL("UPDATE meals SET slot_id = NULL WHERE user_id = ? AND slot_id = ?", new Object[]{userId, id});
                db.execSQL("DELETE FROM meal_slots WHERE id = ?", new Object[]{id});
            }
        });
        return slots(userId);
    }

    private JSONArray copyMealsFrom(String userId, String from, String to) throws ApiException, JSONException {
        write(db -> {
            List<ContentValues> copies = new ArrayList<>();
            try (Cursor c = db.rawQuery(
                    "SELECT name, calories, protein, carbs, fat, slot_id FROM meals " +
                    "WHERE user_id = ? AND date = ? ORDER BY created_at, rowid", new String[]{userId, from})) {
                while (c.moveToNext()) {
                    ContentValues meal = new ContentValues();
                    meal.put("id", Rows.newId());
                    meal.put("user_id", userId);
                    meal.put("date", to);
                    meal.put("name", c.getString(0));
                    for (int i = 1; i <= 4; i++) {
                        String column = c.getColumnName(i);
                        if (c.isNull(i)) meal.putNull(column);
                        else meal.put(column, c.getDouble(i));
                    }
                    meal.put("slot_id", c.getString(5));
                    copies.add(meal);
                }
            }
            for (ContentValues meal : copies) db.insertOrThrow("meals", null, meal);
        });
        return query("SELECT " + MEAL_COLUMNS + " FROM meals WHERE user_id = ? AND date = ? ORDER BY created_at, rowid",
            userId, to);
    }

    private JSONArray slots(String userId) throws JSONException {
        return query("SELECT " + SLOT_COLUMNS + " FROM meal_slots WHERE user_id = ? ORDER BY position", userId);
    }

    // ── Apoio ─────────────────────────────────────────────────────────────

    private JSONArray query(String sql, String... args) throws JSONException {
        return Rows.read(database.getReadableDatabase().rawQuery(sql, args));
    }

    interface Write {
        void run(SQLiteDatabase db) throws ApiException, JSONException;
    }

    /** Executa as escritas numa transação só (tudo ou nada). */
    private void write(Write work) throws ApiException {
        SQLiteDatabase db = database.getWritableDatabase();
        synchronized (database) {
            db.beginTransaction();
            try {
                work.run(db);
                db.setTransactionSuccessful();
            } catch (JSONException e) {
                throw new ApiException(400, "Parâmetros inválidos: " + e.getMessage());
            } finally {
                db.endTransaction();
            }
        }
    }
}
