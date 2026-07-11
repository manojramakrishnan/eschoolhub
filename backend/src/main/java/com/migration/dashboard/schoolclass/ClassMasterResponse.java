package com.migration.dashboard.schoolclass;

public record ClassMasterResponse(
        Long id,
        String name,
        Integer displayOrder,
        boolean active
) {
    public static ClassMasterResponse from(ClassMaster item) {
        return new ClassMasterResponse(item.getId(), item.getName(), item.getDisplayOrder(), item.isActive());
    }
}
