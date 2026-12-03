import { useMutation, useQuery } from '@tanstack/react-query';
import {
  getDashboardSummary,
  getMaterials,
  getRestockRecommendations,
  postAssistantChat,
} from '../api/services';

export function useGmDashboardData({
  selectedDate,
  statusFilter = 'all',
  searchQuery = '',
  simulateEmptyRestock = false,
  simulateFallbackRestock = false,
} = {}) {
  const summaryQuery = useQuery({
    queryKey: ['dashboard-summary', selectedDate],
    queryFn: () => getDashboardSummary({ date: selectedDate }),
  });

  const materialsQuery = useQuery({
    queryKey: ['materials', statusFilter, searchQuery],
    queryFn: () =>
      getMaterials({
        status: statusFilter,
        search: searchQuery,
      }),
  });

  const restockQuery = useQuery({
    queryKey: [
      'restock-recommendations',
      selectedDate,
      simulateEmptyRestock,
      simulateFallbackRestock,
    ],
    queryFn: () =>
      getRestockRecommendations({
        date: selectedDate,
        simulateEmpty: simulateEmptyRestock,
        simulateFallback: simulateFallbackRestock,
      }),
  });

  const chatMutation = useMutation({
    mutationFn: ({ text }) => postAssistantChat({ text }),
  });

  return {
    summaryQuery,
    materialsQuery,
    restockQuery,
    chatMutation,
  };
}
