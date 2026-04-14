package com.shiptrack.shiptrack_backend.dto;

public class UserStatusUpdateRequest {

    private boolean blocked;

    public boolean isBlocked() {
        return blocked;
    }

    public void setBlocked(boolean blocked) {
        this.blocked = blocked;
    }
}
