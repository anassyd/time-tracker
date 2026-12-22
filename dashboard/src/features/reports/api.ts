import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { reportSummaryResponseSchema } from '@time-tracker/shared';
import type { ReportGroup, ReportSummary } from '@time-tracker/shared';
import { apiDownload, apiRequest, saveBlob } from '../../lib/api/client';

export interface ReportParams {
  readonly from: string;
  readonly to: string;
  readonly groupBy: ReportGroup;
  readonly userId?: string | undefined;
}

export function useReportSummary(params: ReportParams, isEnabled = true): UseQueryResult<ReportSummary> {
  return useQuery({
    queryKey: ['reports', 'summary', params],
    queryFn: () =>
      apiRequest('/reports/summary', reportSummaryResponseSchema, {
        query: { from: params.from, to: params.to, groupBy: params.groupBy, userId: params.userId },
      }),
    enabled: isEnabled,
    placeholderData: keepPreviousData,
  });
}

export function useExportReport(): UseMutationResult<void, Error, ReportParams> {
  return useMutation({
    mutationFn: async (params) => {
      const { blob, filename } = await apiDownload(
        '/reports/export',
        { from: params.from, to: params.to, groupBy: params.groupBy, userId: params.userId },
        `time-report_${params.from}_${params.to}.csv`,
      );
      saveBlob(blob, filename);
    },
  });
}
