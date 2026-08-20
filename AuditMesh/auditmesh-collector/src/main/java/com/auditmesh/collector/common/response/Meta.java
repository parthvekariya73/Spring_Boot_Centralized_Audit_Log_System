package com.auditmesh.collector.common.response;

import lombok.Builder;
import lombok.Getter;

/**
 * AuditMesh v2 — Pagination metadata for list API responses.
 */
@Getter
@Builder
public class Meta {

    private final int  page;
    private final int  size;
    private final long totalElements;
    private final int  totalPages;
    private final boolean first;
    private final boolean last;

    public static Meta of(int page, int size, long totalElements, int totalPages) {
        return Meta.builder()
                .page(page)
                .size(size)
                .totalElements(totalElements)
                .totalPages(totalPages)
                .first(page == 0 || page == 1)
                .last(page >= totalPages)
                .build();
    }

    public static Meta fromSpringPage(org.springframework.data.domain.Page<?> springPage) {
        return Meta.builder()
                .page(springPage.getNumber() + 1)   // 1-indexed for API consumers
                .size(springPage.getSize())
                .totalElements(springPage.getTotalElements())
                .totalPages(springPage.getTotalPages())
                .first(springPage.isFirst())
                .last(springPage.isLast())
                .build();
    }
}
