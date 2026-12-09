import { RestartAlt, Search } from '@mui/icons-material';
import { Alert, Box, Button, Grid, Tooltip } from '@mui/material';
import dayjs from 'dayjs';
import { useMemo, useRef, useState } from 'react';

import {
	AHU_LOG_COLUMN_MAPPING,
	AHU_LOG_PARAMETER_OPTIONS,
	getAhuErrorMessage,
} from '../../constants/ahuLogs';
import { api } from '../../helpers/api';
import { API_URLS } from '../../helpers/apiUrls';
import { exportToCSV } from '../../helpers/exports';
import { formatNumber } from '../../helpers/formatters';
import { filterLogRowsForDisplay, getLogColumnKeys } from '../../helpers/logs';
import { useAhuSlaves } from '../../hooks/useAhuSlaves';
import { CustomAutocomplete } from '../common/CustomAutocomplete';
import { CustomDatePicker } from '../common/CustomDatePicker';
import { CustomTable } from '../common/CustomTable';
import NoDataFound from '../common/errors/NoDataFound';
import { Loading } from '../common/Loading';
import VyntarButtons from '../common/VyntarButtons';

const DEFAULT_PAGE_SIZE = 100;
// The AHU logs API has no file download, so the export pages through the
// selected range. The cap keeps a very wide range from stalling the tab.
const EXPORT_PAGE_SIZE = 1000;
const EXPORT_MAX_ROWS = 50000;

const getDefaultDateRange = () => [dayjs().subtract(24, 'hour'), dayjs()];

const pickerSx = {
	'& .MuiOutlinedInput-root': {
		borderRadius: 2,
		backgroundColor: 'surface.muted',
		transition: '0.3s',
		'&:hover': {
			backgroundColor: 'background.paper',
		},
	},
};

// Timestamps are naive IST wall-clock strings. dayjs parses a string without
// an offset as local wall-clock and formats it back unchanged, so no browser
// timezone shift is applied.
const formatIstTimestamp = (value) => {
	const date = dayjs(value);
	return date.isValid() ? date.format('DD MMM YYYY HH:mm:ss') : String(value);
};

const formatCellValue = (key, value) => {
	if (value === null || value === undefined || value === '') {
		return '-';
	}
	if (key === 'timestamp') {
		return formatIstTimestamp(value);
	}
	if (typeof value === 'number') {
		return formatNumber(value);
	}
	return String(value);
};

const toQueryRange = (dateTime) => {
	const [start, end] = dateTime || [];
	const format = (date) =>
		date?.isValid?.() ? date.format('YYYY-MM-DD[T]HH:mm:ss') : '';
	return { start: format(start), end: format(end) };
};

// Freezes what the user submitted, so paging and export keep using it even
// after the filters are edited without searching again.
const toQuery = (payload) => ({
	slaveId: payload?.slave_id?.value ?? '',
	slaveLabel: payload?.slave_id?.label ?? '',
	parameters: payload?.parameters || [],
	...toQueryRange(payload?.dateTime),
});

const fetchLogsPage = (query, limit, offset) =>
	api.get(
		API_URLS.AHU_LOGS_DATA(query.slaveId, query.start, query.end, limit, offset)
	);

const AHULogsFilterHeader = ({
	slaveOptions,
	slavesLoading,
	handleSearch,
	handleReset,
	handleDownload,
	payload,
	setPayload,
	tableLoading,
	downloadLoading,
	canDownload,
}) => {
	const handleFieldCh = (key, value) => {
		setPayload((prev) => ({
			...prev,
			[key]: value,
		}));
	};

	return (
		<Box
			sx={{
				pb: 1,
				borderBottom: '1px dashed',
				borderColor: 'divider',
			}}
		>
			<Grid container gap={2} alignItems="center">
				<Grid item xs={12} sm md={2.5} lg={2.2}>
					<CustomAutocomplete
						options={slaveOptions}
						onChange={(val) => handleFieldCh('slave_id', val)}
						value={payload?.slave_id || ''}
						label={slavesLoading ? 'Loading devices...' : 'Select Devices'}
						size="small"
						sx={pickerSx}
					/>
				</Grid>

				<Grid item xs={12} sm md={2.5} lg={2.2}>
					<CustomAutocomplete
						multiple
						options={AHU_LOG_PARAMETER_OPTIONS}
						onChange={(val) => handleFieldCh('parameters', val)}
						value={payload?.parameters || []}
						label="Select Parameters"
						size="small"
						sx={pickerSx}
					/>
				</Grid>

				<Grid item xs={12} md={5} lg={4}>
					<CustomDatePicker
						mode="datetimerangepicker"
						onChange={(val) => handleFieldCh('dateTime', val)}
						value={payload?.dateTime || ''}
					/>
				</Grid>

				<Grid item xs="auto" display="flex" gap={2} ml={{ xs: 'auto', md: 0 }}>
					<Tooltip title="Search">
						<span>
							<Button
								disabled={!payload?.slave_id || tableLoading}
								variant="contained"
								onClick={handleSearch}
								sx={{
									width: 40,
									height: 40,
									minWidth: 0,
									p: 0,
									borderRadius: 2,
									boxShadow: 'none',
									backgroundColor: (theme) =>
										theme.palette.primary.main || '#1976d2',
									'&:hover': {
										boxShadow: 'none',
										backgroundColor: (theme) =>
											theme.palette.primary.dark || '#115293',
									},
								}}
							>
								<Search sx={{ fontSize: 20, color: '#fff' }} />
							</Button>
						</span>
					</Tooltip>

					<Tooltip title="Reset">
						<span>
							<Button
								variant="contained"
								disabled={tableLoading}
								onClick={handleReset}
								sx={{
									width: 40,
									height: 40,
									minWidth: 0,
									p: 0,
									borderRadius: 2,
									boxShadow: 'none',
									backgroundColor: 'surface.muted',
									color: 'text.secondary',
									'&:hover': {
										boxShadow: 'none',
										backgroundColor: 'action.hover',
										color: 'text.primary',
									},
								}}
							>
								<RestartAlt sx={{ fontSize: 20 }} />
							</Button>
						</span>
					</Tooltip>
				</Grid>

				<Grid item xs md="auto" display="flex" gap={2} ml="auto">
					<VyntarButtons.Download
						label="Download CSV"
						disableElevation
						disabled={!canDownload || tableLoading}
						isDownloadLoading={downloadLoading}
						onClick={handleDownload}
					/>
				</Grid>
			</Grid>
		</Box>
	);
};

const AHULogs = () => {
	const { slaveOptions, slavesLoading, slavesError } = useAhuSlaves();
	const [loading, setLoading] = useState(false);
	const [downloadLoading, setDownloadLoading] = useState(false);
	const [error, setError] = useState(null);
	const [logsData, setLogsData] = useState(null);
	const [submittedQuery, setSubmittedQuery] = useState(null);
	const [payload, setPayload] = useState({
		dateTime: getDefaultDateRange(),
	});
	const [pagination, setPagination] = useState({
		limit: DEFAULT_PAGE_SIZE,
		offset: 0,
	});
	const [totalRows, setTotalRows] = useState(0);
	// Only the newest request may write state — a slow earlier page must not
	// overwrite the page the user has since moved to.
	const requestIdRef = useRef(0);

	const tablePageIndex = Math.floor(pagination.offset / pagination.limit);

	const logsColumns = useMemo(() => {
		if (!logsData?.length) {
			return [];
		}

		return getLogColumnKeys(logsData).map((key) => ({
			accessorKey: key,
			header: AHU_LOG_COLUMN_MAPPING[key] ?? key,
			meta: key === 'timestamp' ? { sticky: 'left' } : undefined,
			cell: (info) => formatCellValue(key, info.getValue()),
		}));
	}, [logsData]);

	const loadPage = async (query, nextPagination) => {
		const requestId = ++requestIdRef.current;
		setLoading(true);
		setError(null);
		setPagination(nextPagination);

		try {
			const res = await fetchLogsPage(
				query,
				nextPagination.limit,
				nextPagination.offset
			);
			if (requestId !== requestIdRef.current) {
				return;
			}
			if (!res?.success) {
				throw { data: res };
			}
			setLogsData(
				filterLogRowsForDisplay(
					res?.data?.logs || [],
					query.parameters,
					Object.keys(AHU_LOG_COLUMN_MAPPING)
				)
			);
			setTotalRows(res?.meta?.total || 0);
		} catch (err) {
			if (requestId !== requestIdRef.current) {
				return;
			}
			console.error('AHU logs API error:', err);
			setLogsData(null);
			setTotalRows(0);
			setError(getAhuErrorMessage(err, 'Unable to load AHU logs.'));
		} finally {
			if (requestId === requestIdRef.current) {
				setLoading(false);
			}
		}
	};

	const handleSearch = () => {
		const query = toQuery(payload);
		if (!query.slaveId) {
			return;
		}
		setSubmittedQuery(query);
		// A new search always starts from the first page.
		loadPage(query, { limit: pagination.limit, offset: 0 });
	};

	const handleReset = () => {
		requestIdRef.current += 1;
		setPayload((prev) => ({
			...(prev || {}),
			dateTime: getDefaultDateRange(),
		}));
		setSubmittedQuery(null);
		setLogsData(null);
		setError(null);
		setLoading(false);
		setTotalRows(0);
		setPagination({ limit: DEFAULT_PAGE_SIZE, offset: 0 });
	};

	const handlePageChange = (_event, newPageIndex) => {
		if (!submittedQuery) {
			return;
		}
		loadPage(submittedQuery, {
			limit: pagination.limit,
			offset: newPageIndex * pagination.limit,
		});
	};

	const handleRowsPerPageChange = (event) => {
		if (!submittedQuery) {
			return;
		}
		loadPage(submittedQuery, {
			limit: parseInt(event.target.value, 10),
			offset: 0,
		});
	};

	const handleDownload = async () => {
		if (!submittedQuery || !logsColumns.length) {
			return;
		}

		setDownloadLoading(true);
		try {
			const rows = [];
			let offset = 0;
			let hasMore = true;
			// Advance by `limit`, driven by `meta.has_more`, per the API contract.
			while (hasMore && rows.length < EXPORT_MAX_ROWS) {
				const res = await fetchLogsPage(
					submittedQuery,
					EXPORT_PAGE_SIZE,
					offset
				);
				if (!res?.success) {
					throw { data: res };
				}
				rows.push(...(res?.data?.logs || []));
				hasMore = Boolean(res?.meta?.has_more);
				offset += EXPORT_PAGE_SIZE;
			}

			const exportRows = filterLogRowsForDisplay(
				rows.slice(0, EXPORT_MAX_ROWS),
				submittedQuery.parameters,
				Object.keys(AHU_LOG_COLUMN_MAPPING)
			).map((row) => ({
				...row,
				...(row.timestamp
					? { timestamp: formatIstTimestamp(row.timestamp) }
					: {}),
			}));

			const slaveName = submittedQuery.slaveLabel
				? `_${submittedQuery.slaveLabel.replace(/[^\w-]+/g, '_')}`
				: '';
			exportToCSV(exportRows, logsColumns, `ahu_logs${slaveName}`);
		} catch (err) {
			console.error('AHU logs export error:', err);
			setError(getAhuErrorMessage(err, 'Unable to export AHU logs.'));
		} finally {
			setDownloadLoading(false);
		}
	};

	return (
		<Box
			sx={{
				height: '100%',
			}}
		>
			<AHULogsFilterHeader
				slaveOptions={slaveOptions}
				slavesLoading={slavesLoading}
				handleSearch={handleSearch}
				handleReset={handleReset}
				handleDownload={handleDownload}
				payload={payload}
				setPayload={setPayload}
				tableLoading={loading}
				downloadLoading={downloadLoading}
				canDownload={Boolean(submittedQuery && logsData?.length)}
			/>

			<Box
				height={{
					xs: 'calc(100% - 219px)',
					sm: 'calc(100% - 163px)',
					md: 'calc(100% - 107px)',
					lg: 'calc(100% - 51px)',
				}}
				pt={1}
				overflow="auto"
			>
				{slavesError && (
					<Alert severity="error" sx={{ mb: 1 }}>
						{slavesError}
					</Alert>
				)}
				{error && (
					<Alert severity="error" sx={{ mb: 1 }} onClose={() => setError(null)}>
						{error}
					</Alert>
				)}
				{loading ? (
					<Loading />
				) : !logsData?.length ? (
					<NoDataFound
						message={
							submittedQuery && !error
								? 'No AHU readings found for the selected device and date range'
								: 'Select a device and date range, then click Search to view logs'
						}
					/>
				) : (
					<CustomTable
						data={logsData}
						columns={logsColumns}
						fillWidth
						pageIndex={tablePageIndex}
						pageSize={pagination.limit}
						totalRowCount={totalRows}
						onPageChange={handlePageChange}
						onRowsPerPageChange={handleRowsPerPageChange}
					/>
				)}
			</Box>
		</Box>
	);
};

export default AHULogs;
