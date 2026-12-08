package app.vanguard.os;

import android.content.Context;
import android.content.SharedPreferences;

/** Credentials (revocable widget token) and the last known day state for the food widgets. */
final class FoodWidgetStore {

    private static final String PREFS = "vanguard_food_widget";
    private static final String KEY_BASE_URL = "base_url";
    private static final String KEY_USER_ID = "user_id";
    private static final String KEY_TOKEN = "token";
    private static final String KEY_STATE = "state_json";
    private static final String KEY_TASKS_STATE = "tasks_state_json";
    private static final String KEY_TASKS_TAB = "tasks_tab";
    private static final String KEY_FINANCE_STATE = "finance_state_json";

    private FoodWidgetStore() {}

    private static SharedPreferences prefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static void saveCredentials(Context context, String baseUrl, String userId, String token) {
        prefs(context).edit()
            .putString(KEY_BASE_URL, baseUrl)
            .putString(KEY_USER_ID, userId)
            .putString(KEY_TOKEN, token)
            .remove(KEY_STATE)
            .remove(KEY_TASKS_STATE)
            .remove(KEY_FINANCE_STATE)
            .apply();
    }

    /** Zapomina odrzucony token; przy następnym otwarciu aplikacja widzi brak userId i rejestruje widget od nowa. */
    static void forgetCredentials(Context context) {
        prefs(context).edit().remove(KEY_USER_ID).remove(KEY_TOKEN).apply();
    }

    static boolean hasCredentials(Context context) {
        SharedPreferences p = prefs(context);
        return p.getString(KEY_TOKEN, null) != null && p.getString(KEY_USER_ID, null) != null;
    }

    static String baseUrl(Context context) { return prefs(context).getString(KEY_BASE_URL, null); }

    static String userId(Context context) { return prefs(context).getString(KEY_USER_ID, null); }

    static String token(Context context) { return prefs(context).getString(KEY_TOKEN, null); }

    static void saveState(Context context, String json) { prefs(context).edit().putString(KEY_STATE, json).apply(); }

    static String state(Context context) { return prefs(context).getString(KEY_STATE, null); }

    static void saveTasksState(Context context, String json) { prefs(context).edit().putString(KEY_TASKS_STATE, json).apply(); }

    static String tasksState(Context context) { return prefs(context).getString(KEY_TASKS_STATE, null); }

    static void saveTasksTab(Context context, String tab) { prefs(context).edit().putString(KEY_TASKS_TAB, tab).apply(); }

    static String tasksTab(Context context) { return prefs(context).getString(KEY_TASKS_TAB, "tasks"); }

    static void saveFinanceState(Context context, String json) { prefs(context).edit().putString(KEY_FINANCE_STATE, json).apply(); }

    static String financeState(Context context) { return prefs(context).getString(KEY_FINANCE_STATE, null); }
}
