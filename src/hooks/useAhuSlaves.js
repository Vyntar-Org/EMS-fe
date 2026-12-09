import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getAhuErrorMessage } from '../constants/ahuLogs';
import { api } from '../helpers/api';
import { API_URLS } from '../helpers/apiUrls';

export const AHU_SLAVES_QUERY_KEY = ['sub-app-data', 'hvac', 'ahu', 'slaves'];

const fetchAhuSlaves = async () => {
	const response = await api.get(API_URLS.AHU_SLAVES);
	if (response?.success === false) {
		throw new Error(response?.message || 'Unable to load AHU devices.');
	}
	return Array.isArray(response?.data?.slaves) ? response.data.slaves : [];
};

// Parent applications with sub-apps no longer load slaves (see
// CommonDataContext); each sub-app screen loads its own. The list comes back
// in the admin-configured display order, so it is never re-sorted here.
export function useAhuSlaves() {
	const query = useQuery({
		queryKey: AHU_SLAVES_QUERY_KEY,
		queryFn: fetchAhuSlaves,
		staleTime: 5 * 60 * 1000,
	});

	const slaveOptions = useMemo(
		() =>
			(query.data || []).map((slave) => ({
				label: slave?.slave_name,
				value: slave?.slave_id,
			})),
		[query.data]
	);

	return {
		slavesData: query.data || [],
		slaveOptions,
		slavesLoading: query.isLoading,
		slavesError: query.error
			? getAhuErrorMessage(query.error, 'Unable to load AHU devices.')
			: null,
	};
}
