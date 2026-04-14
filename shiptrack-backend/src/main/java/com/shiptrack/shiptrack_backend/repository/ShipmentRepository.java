package com.shiptrack.shiptrack_backend.repository;

import com.shiptrack.shiptrack_backend.model.Shipment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ShipmentRepository extends JpaRepository<Shipment, Long> {
    List<Shipment> findAllByOrderByUpdatedAtDesc();
    List<Shipment> findByCreatedByIgnoreCaseOrderByUpdatedAtDesc(String createdBy);
    Optional<Shipment> findByTrackingIdIgnoreCase(String trackingId);
}
