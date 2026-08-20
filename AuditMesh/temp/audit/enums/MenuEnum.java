package com.topiapi.safephv.common.audit.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * Enum representing all menus in the application.
 * Each menu has:
 * - menuId: Unique identifier for database storage
 * - menuCode: Unique code for programmatic reference
 * - menuName: Display name for UI
 */
@Getter
@RequiredArgsConstructor
public enum MenuEnum {

    // ─────────────────────────── MASTER MENUS (1-99) ───────────────────────────
    UNKNOWN(0, "UNKNOWN", "Unknown Menu"),
    AUTHENTICATE(1, "AUTHENTICATE", "Authenticate"),
    PRODUCT_TYPE(2, "PRODUCT_TYPE", "Product Type"),
    PRODUCT_GROUP(3, "PRODUCT_GROUP", "Product Group"),
    PRODUCT_GENERIC_NAME(4, "PRODUCT_GENERIC_NAME", "Product Generic Name"),
    QC_CHECKLIST_ERROR_POINT(5,"QC_CHECKLIST_ERROR_POINT","QC Checklist Error"),
    QC_CHECKLIST(6, "QC_CHECKLIST", "QC Checklist"),

    PRODUCT_UNIT(6,"PRODUCT_UNIT","Product Unit"),
    QC_TAB(8, "QC_TAB", "QC Tab"),
    SENDER_TYPE(9, "SENDER_TYPE", "Sender Type"),
    STUDY(10, "STUDY", "Study"),
    STUDY_DRUG(11, "STUDY_DRUG", "Study Drug"),
    PRODUCT(12, "PRODUCT", "Product"),
    PRODUCT_VARIANT(13, "PRODUCT_VARIANT", "Product Variant"),
    PRODUCT_REGULATORY(14, "PRODUCT_REGULATORY", "Product Regulatory"),
    DOCUMENT_UPLOAD(15, "DOCUMENT_UPLOAD", "Document Upload"),


    // ─────────────────────────── CASE MENUS (100-199) ──────────────────────────
    PATIENT_INFORMATION(100, "PATIENT_INFORMATION", "Patient Information"),
    CASE_GENERAL_DETAIL(101, "CASE_GENERAL_DETAIL", "Case General Detail"),
    CASE_SOURCE_IDENTIFIERS_DETAIL(102, "CASE_SOURCE_IDENTIFIERS_DETAIL", "Case Source Identifiers Detail"),
    CASE_LINKED_REPORT_DETAIL(103, "CASE_LINKED_REPORT_DETAIL", "Case Linked Report Detail"),
    CASE_AMENDMENT_FOLLOWUP_DETAIL(104, "CASE_AMENDMENT_FOLLOWUP_DETAIL", "Case Amendment Follow-up Detail"),
    CASE_GENERAL_STUDY_DETAIL(105, "CASE_GENERAL_STUDY_DETAIL", "Case General Study Detail"),
    CASE_REPORTER_DETAIL(106, "CASE_REPORTER_DETAIL", "Case Reporter Detail"),
    CASE_REPORTER_LITERATURE_DETAIL(107, "CASE_REPORTER_LITERATURE_DETAIL", "Case Reporter Literature Detail"),
    CASE_PATIENT_NEONATE_INFORMATION(108, "CASE_PATIENT_NEONATE_INFORMATION", "Case Patient Neonate Information"),
    CASE_PATIENT_PREGNANCY_INFORMATION(109, "CASE_PATIENT_PREGNANCY_INFORMATION", "Case Patient Pregnancy Information"),
    CASE_PATIENT_EVENT_DEATH_DETAIL(110, "CASE_PATIENT_EVENT_DEATH_DETAIL", "Case Patient Event Death Detail"),
    CASE_PATIENT_MEDICAL_OTHER_RELAVENT_HISTORY_DETAIL(111, "CASE_PATIENT_MEDICAL_OTHER_RELAVENT_HISTORY_DETAIL", "Case Patient Medical Other Relavent History Detail"),
    CASE_PATIENT_PAST_DRUG_HISTORY_DETAIL(112, "CASE_PATIENT_PAST_DRUG_HISTORY_DETAIL", "Case Patient Past Drug History Detail"),
    CASE_PATIENT_LAB_TEST_DETAIL(113, "CASE_PATIENT_LAB_TEST_DETAIL", "Case Patient Lab Test Detail"),
    CASE_PATIENT_CONCURRENT_CONDITIONS_DETAIL(114, "CASE_PATIENT_CONCURRENT_CONDITIONS_DETAIL", "Case Patient Concurrent Conditions Detail"),
    CASE_PARENT_DETAILS(115, "CASE_PARENT_DETAILS", "Case Parent Details"),
    CASE_PARENT_PREGNANCY_DETAILS(116, "CASE_PARENT_PREGNANCY_DETAILS", "Case Parent Pregnancy Details"),
    CASE_PARENT_EVENT_DEATH_DETAIL(117, "CASE_PARENT_EVENT_DEATH_DETAIL", "Case Parent Event Death Detail"),
    CASE_PARENT_MEDICAL_OTHER_RELAVENT_HISTORY_DETAIL(118, "CASE_PARENT_MEDICAL_OTHER_RELAVENT_HISTORY_DETAIL", "Case Parent Medical Other Relavent History Detail"),
    CASE_PARENT_PAST_DRUG_HISTORY_DETAIL(119, "CASE_PARENT_PAST_DRUG_HISTORY_DETAIL", "Case Parent Past Drug History Detail"),
    CASE_PARENT_CONCURRENT_CONDITIONS_DETAIL(119, "CASE_PARENT_CONCURRENT_CONDITIONS_DETAIL", "Case Parent Concurrent Conditions Detail"),
    CASE_PARENT_LAB_TEST_DETAIL(113, "CASE_PARENt_LAB_TEST_DETAIL", "Case Parent Lab Test Detail"),
    ;

    private final int menuId;
    private final String menuCode;
    private final String menuName;

    /**
     * Get MenuEnum by menuId
     *
     * @param menuId the menu ID
     * @return MenuEnum or UNKNOWN if not found
     */
    public static MenuEnum fromId(int menuId) {
        for (MenuEnum menu : values()) {
            if (menu.getMenuId() == menuId) {
                return menu;
            }
        }
        return UNKNOWN;
    }

    /**
     * Get MenuEnum by menuCode
     *
     * @param menuCode the menu code
     * @return MenuEnum or UNKNOWN if not found
     */
    public static MenuEnum fromCode(String menuCode) {
        if (menuCode == null) return UNKNOWN;

        for (MenuEnum menu : values()) {
            if (menu.getMenuCode().equalsIgnoreCase(menuCode)) {
                return menu;
            }
        }
        return UNKNOWN;
    }

    /**
     * Get MenuEnum by menuName
     *
     * @param menuName the menu name
     * @return MenuEnum or UNKNOWN if not found
     */
    public static MenuEnum fromName(String menuName) {
        if (menuName == null) return UNKNOWN;

        for (MenuEnum menu : values()) {
            if (menu.getMenuName().equalsIgnoreCase(menuName)) {
                return menu;
            }
        }
        return UNKNOWN;
    }

    /**
     * Check if menuId is valid
     *
     * @param menuId the menu ID
     * @return true if valid
     */
    public static boolean isValidId(int menuId) {
        return fromId(menuId) != UNKNOWN;
    }

    /**
     * Get all menu IDs
     *
     * @return array of menu IDs
     */
    public static int[] getAllIds() {
        MenuEnum[] values = values();
        int[] ids = new int[values.length - 1]; // Exclude UNKNOWN
        int index = 0;
        for (MenuEnum menu : values) {
            if (menu != UNKNOWN) {
                ids[index++] = menu.getMenuId();
            }
        }
        return ids;
    }

    /**
     * Get all menu codes
     *
     * @return array of menu codes
     */
    public static String[] getAllCodes() {
        MenuEnum[] values = values();
        String[] codes = new String[values.length - 1]; // Exclude UNKNOWN
        int index = 0;
        for (MenuEnum menu : values) {
            if (menu != UNKNOWN) {
                codes[index++] = menu.getMenuCode();
            }
        }
        return codes;
    }

    @Override
    public String toString() {
        return String.format("Menu{id=%d, code='%s', name='%s'}", menuId, menuCode, menuName);
    }
}
