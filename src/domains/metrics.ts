export type RlsContext = {
  tenantId: string;
  organizationIds?: number[];
  locationIds?: number[];
};

export type MetricsFilter = {
  dateRange?: {
    start: string;
    end: string;
  };
  regionIds?: number[];
  assetTypes?: string[];
  serialNumber?: string;
  limit?: number;
};

export type MetricRecord = {
  id: number;
  tenantId: string;
  organizationId: number;
  locationId: number;
  regionId: number;
  assetType: string;
  serialNumber: string;
  processedCount: number;
  errorCount: number;
  recordedAt: string;
};

export class Metrics {
  constructor(private readonly records: MetricRecord[]) {}

  applyRls(context: RlsContext): Metrics {
    return new Metrics(
      this.records.filter((record) => {
        if (record.tenantId !== context.tenantId) return false;

        if (
          context.organizationIds?.length &&
          !context.organizationIds.includes(record.organizationId)
        ) {
          return false;
        }

        if (
          context.locationIds?.length &&
          !context.locationIds.includes(record.locationId)
        ) {
          return false;
        }

        return true;
      }),
    );
  }

  filterBy(filter: MetricsFilter): Metrics {
    let next = this.records;

    if (filter.dateRange) {
      const start = filter.dateRange.start;
      const end = filter.dateRange.end;
      next = next.filter(
        (record) => record.recordedAt >= start && record.recordedAt <= end,
      );
    }

    if (filter.regionIds?.length) {
      next = next.filter((record) => filter.regionIds!.includes(record.regionId));
    }

    if (filter.assetTypes?.length) {
      next = next.filter((record) =>
        filter.assetTypes!.includes(record.assetType),
      );
    }

    if (filter.serialNumber) {
      next = next.filter((record) =>
        record.serialNumber.includes(filter.serialNumber!),
      );
    }

    return new Metrics(next);
  }

  sortByDateDesc(): Metrics {
    return new Metrics(
      [...this.records].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt)),
    );
  }

  take(limit?: number): Metrics {
    if (!limit) return this;
    return new Metrics(this.records.slice(0, limit));
  }

  summarize() {
    const totalProcessed = this.records.reduce(
      (sum, record) => sum + record.processedCount,
      0,
    );
    const totalErrors = this.records.reduce(
      (sum, record) => sum + record.errorCount,
      0,
    );

    return {
      rowCount: this.records.length,
      totalProcessed,
      totalErrors,
      errorRate:
        totalProcessed === 0
          ? 0
          : Number((totalErrors / totalProcessed).toFixed(4)),
    };
  }

  toJSON() {
    return this.records;
  }
}
