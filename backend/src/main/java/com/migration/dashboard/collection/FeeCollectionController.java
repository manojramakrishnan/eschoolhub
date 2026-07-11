package com.migration.dashboard.collection;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/collections")
public class FeeCollectionController {

    private final FeeCollectionService feeCollectionService;

    public FeeCollectionController(FeeCollectionService feeCollectionService) {
        this.feeCollectionService = feeCollectionService;
    }

    @GetMapping
    public List<FeeCollectionResponse> getCollections() {
        return feeCollectionService.getCollections();
    }

    @PostMapping
    public FeeCollectionResponse createCollection(@Valid @RequestBody FeeCollectionRequest request) {
        return feeCollectionService.createCollection(request);
    }

    @PutMapping("/{id}")
    public FeeCollectionResponse updateCollection(@PathVariable Long id, @Valid @RequestBody FeeCollectionRequest request) {
        return feeCollectionService.updateCollection(id, request);
    }

    @PostMapping("/{id}/receipt/print")
    public FeeCollectionResponse markReceiptPrinted(@PathVariable Long id) {
        return feeCollectionService.markReceiptPrinted(id);
    }

    @PostMapping("/{id}/receipt/void")
    public FeeCollectionResponse voidReceipt(@PathVariable Long id, @Valid @RequestBody VoidReceiptRequest request) {
        return feeCollectionService.voidReceipt(id, request);
    }
}
