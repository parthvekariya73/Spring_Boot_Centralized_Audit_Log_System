package com.topiapi.safephv.common.audit.annotation;


import com.topiapi.safephv.common.audit.enums.AuditActionEnum;
import com.topiapi.safephv.common.audit.enums.MenuEnum;

import java.lang.annotation.*;

@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface AuditLog {

    // Required
    AuditActionEnum action();

    MenuEnum menu();

    // Optional metadata
    String description() default "";

    // Data capture flags

    boolean captureRequest() default true;

    boolean captureResponse() default false;

    boolean captureOldData() default false;

    // Old-data resolution

    String fetchMethod() default "";

    String trackerParam() default "";

    // tracker_id
    String trackerIdField() default "auditTrackerId";
}