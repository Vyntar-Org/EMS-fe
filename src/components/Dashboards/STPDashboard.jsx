import { LocationOn, Opacity, Recycling } from '@mui/icons-material';
import {
	Box,
	Grid,
	ToggleButton,
	ToggleButtonGroup,
	Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';

import { api } from '../../helpers/api';
import { API_URLS } from '../../helpers/apiUrls';
import {
	formatChartValue,
	getCategoricalColors,
} from '../../helpers/chartConfig';
import { smartParseDate } from '../../helpers/dateParse';
import CustomApexChart from '../common/CustomApexChart';
import CustomCard from '../common/CustomCard';
import NoDataFound from '../common/errors/NoDataFound';
import StatCardForTodayYesterday from '../common/MetricCards/StatCardForTodayYesterday';
import SiteLocationMap from '../common/SiteLocationMap';
import STPDashboardSkeleton from '../skeletonLoaders/STPDashboardSkeleton';

// Distinct, topic-matched accents for each card — reused deterministically
// from the same colorblind-safe categorical palette used by the trend
// charts below, so the whole dashboard shares one consistent color system.
const PALETTE = getCategoricalColors(8);
const INTAKE_ACCENT = PALETTE[0];
const TREATED_ACCENT = PALETTE[2];
const QUALITY_ACCENT = PALETTE[6];

const formatTimeCategory = (value) => {
	const parsed = smartParseDate(value);
	return parsed ? parsed.format('hh:mm A') : String(value ?? '');
};

const TREND_RANGE_LABELS = {
	'1H': 'Last 1 hour',
	'6H': 'Last 6 hours',
	'24H': 'Last 24 hours',
	'7D': 'Last 7 days',
};

const getTrendSeriesLabel = (name) => {
	const normalized = String(name || '').toLowerCase();
	if (normalized.includes('ph')) {
		return 'pH';
	}
	if (normalized.includes('tds')) {
		return 'TDS';
	}
	if (normalized.includes('cod')) {
		return 'COD';
	}
	if (normalized.includes('bod')) {
		return 'BOD';
	}
	return name;
};

const findTrendSeriesLabel = (series, keyword) => {
	const name = series.find((item) =>
		String(item?.name || '')
			.toLowerCase()
			.includes(keyword)
	)?.name;
	return name ? getTrendSeriesLabel(name) : undefined;
};

const getTrendAxisMax = (series, labels) => {
	const values = series
		.filter((item) => labels.includes(item.name))
		.flatMap((item) => item.data || [])
		.map((point) =>
			Number(point && typeof point === 'object' ? point.y : point)
		)
		.filter(Number.isFinite);
	const maximum = Math.max(0, ...values);
	if (maximum === 0) {
		return 1;
	}
	const step = 10 ** Math.floor(Math.log10(maximum));
	return Math.ceil((maximum * 1.1) / step) * step;
};

const hasTrendData = (series, indices) =>
	(series?.data || []).some((point, index) => {
		if (!indices.includes(index)) {
			return false;
		}
		const value = point && typeof point === 'object' ? point.y : point;
		return (
			value !== null &&
			value !== undefined &&
			value !== '' &&
			Number.isFinite(Number(value))
		);
	});

const getTrendRangeIndices = (categories, range) => {
	const rangeHours = { '1H': 1, '6H': 6, '24H': 24, '7D': 168 }[range];
	const timestamps = categories.map((category) => {
		const parsed = smartParseDate(category);
		return parsed?.valueOf() ?? null;
	});

	// Time-only categories need a day rollover when a trend crosses midnight.
	const timeOnly = categories.every((category) =>
		/^\d{1,2}:\d{2}(?::\d{2})?\s?(?:AM|PM)?$/i.test(String(category))
	);
	if (timeOnly) {
		for (let index = 1; index < timestamps.length; index += 1) {
			if (
				timestamps[index] !== null &&
				timestamps[index - 1] !== null &&
				timestamps[index] < timestamps[index - 1] - 12 * 60 * 60 * 1000
			) {
				timestamps[index] += 24 * 60 * 60 * 1000;
			}
		}
	}

	const validTimestamps = timestamps.filter((value) => value !== null);
	if (!validTimestamps.length) {
		return categories.map((_, index) => index);
	}
	const latest = Math.max(...validTimestamps);
	const earliest = latest - rangeHours * 60 * 60 * 1000;
	return timestamps.flatMap((timestamp, index) =>
		timestamp !== null && timestamp >= earliest && timestamp <= latest
			? [index]
			: []
	);
};

const STPDashboard = () => {
	const [overviewData, setOverviewData] = useState(null);
	const [isLoading, setIsLoading] = useState(true);
	const [historyTrends, setHistoryTrends] = useState(null);
	const [waterComparison, setWaterComparison] = useState(null);
	const [trendRange, setTrendRange] = useState('24H');

	const fetchDashboardOverviewData = async () => {
		setIsLoading(true);
		try {
			const [overviewRes, historicalTrendsRes, waterComparisonRes] =
				await Promise.all([
					api.get(API_URLS.STP_DASHBOARD_OVERVIEW),
					api.get(API_URLS.STP_DASHBOARD_HISTORICAL_TRENDS),
					api.get(API_URLS.STP_DASHBOARD_WATER_COMPARISON),
				]);
			if (overviewRes?.success) {
				setOverviewData(overviewRes?.data);
			}
			if (historicalTrendsRes?.success) {
				setHistoryTrends({
					...historicalTrendsRes?.data,
					meta: historicalTrendsRes?.meta,
				});
			}
			if (waterComparisonRes?.success) {
				setWaterComparison({
					...waterComparisonRes?.data,
					meta: waterComparisonRes?.meta,
				});
			}
		} catch (error) {
			console.error('One of the API calls failed:', error);
		} finally {
			setIsLoading(false);
		}
	};

	useEffect(() => {
		fetchDashboardOverviewData();
	}, []);

	const summaryData = overviewData?.cards?.reduce((acc, card) => {
		if (card?.title) {
			const cleanKey = card.title.toLowerCase().trim().replace(/\s+/g, '_');

			acc[cleanKey] = card;
		}
		return acc;
	}, {});

	const location = {
		lat: overviewData?.locations[0]?.latitude || 0,
		lon: overviewData?.locations[0]?.longitude || 0,
	};
	const trendSeries = historyTrends?.series || [];
	const trendRangeIndices = getTrendRangeIndices(
		historyTrends?.categories || [],
		trendRange
	);
	const visibleTrendCategories = (historyTrends?.categories || []).filter(
		(_, index) => trendRangeIndices.includes(index)
	);
	const latestTrendTime = smartParseDate(
		visibleTrendCategories[visibleTrendCategories.length - 1]
	);
	const availableTrendSeries = trendSeries.filter((series) =>
		hasTrendData(series, trendRangeIndices)
	);
	const availableTrendNames = availableTrendSeries.map((series) => series.name);
	const displayedTrendSeries = availableTrendSeries;
	const chartTrendSeries = displayedTrendSeries.map((series) => ({
		...series,
		data: (series.data || []).filter((_, index) =>
			trendRangeIndices.includes(index)
		),
		name: getTrendSeriesLabel(series.name),
	}));
	const tdsTrendLabel = findTrendSeriesLabel(trendSeries, 'tds');
	const phTrendLabel = findTrendSeriesLabel(trendSeries, 'ph');
	const codBodTrendLabels = ['cod', 'bod']
		.map((keyword) => findTrendSeriesLabel(trendSeries, keyword))
		.filter(Boolean);
	const trendYAxes = [
		...(tdsTrendLabel
			? [
					{
						seriesName: tdsTrendLabel,
						show: true,
						showAlways: true,
						min: 0,
						title: { text: 'TDS (ppm)' },
					},
			  ]
			: []),
		...(phTrendLabel
			? [
					{
						seriesName: phTrendLabel,
						show: true,
						showAlways: true,
						opposite: true,
						title: { text: 'pH' },
						axisBorder: { show: true },
						axisTicks: { show: true },
						labels: {
							show: true,
							formatter: (value) => formatChartValue(value),
						},
					},
			  ]
			: []),
		...(codBodTrendLabels.length
			? [
					{
						seriesName: codBodTrendLabels,
						min: 0,
						max: getTrendAxisMax(chartTrendSeries, codBodTrendLabels),
						show: false,
						labels: { show: false },
						axisBorder: { show: false },
						axisTicks: { show: false },
					},
			  ]
			: []),
	];
	const trendColors = getCategoricalColors(trendSeries.length || 4);
	return isLoading ? (
		<STPDashboardSkeleton />
	) : (
		<Box
			sx={{
				height: '100%',
				display: 'flex',
				flexDirection: 'column',
				// The page shell (PrivateLayout's `main`) clips overflow at the
				// viewport edge rather than scrolling the window, so this
				// dashboard has to manage its own scroll.
				overflowY: 'auto',
			}}
		>
			<Grid container spacing={1.5} height={{ md: '400px' }} flexShrink={0}>
				<Grid item xs={12} md={6} height={{ md: '100%' }}>
					<Grid container height={{ md: '100%' }}>
						<Grid item xs={12} height={{ md: '55%' }}>
							<Grid container spacing={1.5} height={{ md: '100%' }}>
								<Grid item xs={12} sm={6} height={{ xs: 210, md: '100%' }}>
									<CustomCard
										title="Intake Total"
										titleIcon={<Opacity />}
										// icon={<Insights />}
										accentColor={INTAKE_ACCENT}
									>
										{summaryData?.intake_total ? (
											<StatCardForTodayYesterday
												caption="Waste Water"
												value={summaryData?.intake_total?.value || 0}
												previousValue={
													summaryData?.intake_total?.previous_value || 0
												}
												accent={INTAKE_ACCENT}
											/>
										) : (
											<NoDataFound message="Waiting for live device data — readings appear automatically" />
										)}
									</CustomCard>
								</Grid>

								<Grid item xs={12} sm={6} height={{ xs: 210, md: '100%' }}>
									<CustomCard
										title="Treated Water"
										titleIcon={<Recycling />}
										// icon={<Insights />}
										accentColor={TREATED_ACCENT}
									>
										{summaryData?.treated_water ? (
											<StatCardForTodayYesterday
												caption="Out"
												value={summaryData?.treated_water?.value || 0}
												previousValue={
													summaryData?.treated_water?.previous_value || 0
												}
												accent={TREATED_ACCENT}
											/>
										) : (
											<NoDataFound message="Waiting for live device data — readings appear automatically" />
										)}
									</CustomCard>
								</Grid>
							</Grid>
						</Grid>

						<Grid
							item
							xs={12}
							mt={{ xs: 1.5, md: 0 }}
							height={{ xs: 400, sm: 170, md: '45%' }}
						>
							<CustomCard
								title="Water Quality"
								// titleIcon={<Science />}
								accentColor={QUALITY_ACCENT}
							>
								<Grid container sx={{ width: '100%' }}>
									{[
										{ label: 'pH', key: 'ph', unit: 'mg/L' },
										{ label: 'TDS', key: 'tds', unit: 'ppm' },
										{ label: 'COD', key: 'cod', unit: 'mg/L' },
										{ label: 'BOD', key: 'bod', unit: 'mg/L' },
										{ label: 'TSS', key: 'tss', unit: 'mg/L' },
									].map((item, ind) => {
										const gaugeColor = getCategoricalColors(5)[ind];
										return (
											<Grid
												item
												xs={6}
												sm={2.4}
												// height="100%"
												key={`fuel-radial-${ind + 1}`}
												sx={{
													display: 'flex',
													flexDirection: 'column',
													minHeight: 0,
												}}
											>
												<Box flex={1} maxHeight={110}>
													<CustomApexChart
														series={[summaryData?.[item.key]?.value || 0]}
														type="radialBar"
														colors={[gaugeColor]}
														height="100%"
														showToolbar={false}
														customOptions={{
															chart: {
																type: 'radialBar',
																sparkline: { enabled: true },
															},
															plotOptions: {
																radialBar: {
																	startAngle: -90,
																	endAngle: 90,
																	hollow: {
																		size: '60%',
																		background: 'transparent',
																	},
																	track: {
																		background: 'rgba(128, 145, 170, 0.2)',
																		strokeWidth: '97%',
																		margin: 4,
																	},
																	dataLabels: {
																		name: {
																			show: true,
																			fontSize: '11px',
																			offsetY: -8,
																		},
																		value: {
																			show: true,
																			fontSize: '14px',
																			fontWeight: 700,
																			// offsetY: -1,
																			formatter: (val) =>
																				formatChartValue(val) + ' ' + item.unit,
																		},
																	},
																},
															},
															// Standard ApexCharts semi-gauge trick: a full circle's worth
															// of vertical space is allocated even though only the top
															// half is drawn — negative top padding pulls the chart up
															// so the visible arc fills the box instead of leaving a
															// blank gap below it.
															grid: { padding: { top: -10, bottom: -10 } },
															labels: [item.label],
															legend: { show: false },
															stroke: { lineCap: 'round' },
															tooltip: { enabled: false },
														}}
													/>
												</Box>
												{/* <ResponsiveTextWrapper
													fontSize={{ xs: '10px', md: '12px' }}
													color="text.secondary"
													fontWeight={800}
													flexShrink={0}
													value={item.unit}
													align="center"
												/> */}
											</Grid>
										);
									})}
								</Grid>
							</CustomCard>
						</Grid>
					</Grid>
				</Grid>

				<Grid item xs height={{ xs: 400, md: '100%' }}>
					<CustomCard title="Site Location Map" titleIcon={<LocationOn />}>
						<SiteLocationMap
							center={[location.lat, location.lon]}
							title="Weather Station + Solar PV Site"
						/>
					</CustomCard>
				</Grid>
			</Grid>

			<Grid sx={{ mt: 0 }} container spacing={1.5} flex={1} minHeight={0}>
				<Grid item xs={12} md={6} height={{ xs: 400, md: '100%' }}>
					<CustomCard
						title={
							<Box
								component="span"
								sx={{
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'flex-start',
									whiteSpace: 'normal',
									lineHeight: 1.15,
								}}
							>
								<Box
									component="span"
									sx={{ fontSize: '1rem', fontWeight: 700 }}
								>
									Historical Trends
								</Box>
								<Typography
									component="span"
									variant="caption"
									sx={{ color: 'text.secondary', mt: 0.25 }}
								>
									{TREND_RANGE_LABELS[trendRange]}
									{latestTrendTime
										? ` · updated ${latestTrendTime.format('h:mm A')}`
										: ''}
								</Typography>
							</Box>
						}
						accentColor={getCategoricalColors(1)[0]}
						headerAction={
							<Box
								id="stp-historical-trend-tools"
								className="tools"
								display="flex"
								alignItems="center"
								gap={0.5}
								sx={{
									'& .apexcharts-toolbar': {
										position: 'relative !important',
										top: 'auto !important',
										right: 'auto !important',
										left: 'auto !important',
										margin: '0 0 0 2px',
										padding: 0,
										zIndex: 1,
									},
								}}
							>
								<ToggleButtonGroup
									value={trendRange}
									exclusive
									onChange={(_, selected) => {
										if (selected) {
											setTrendRange(selected);
										}
									}}
									aria-label="Historical trend time range"
									sx={{
										p: 0.25,
										border: 0,
										borderRadius: 2,
										bgcolor: '#F1F4F3',
										'& .MuiToggleButtonGroup-grouped': {
											border: 0,
											borderRadius: '6px !important',
											mx: 0.2,
										},
									}}
								>
									{['1H', '6H', '24H'].map((range) => (
										<ToggleButton
											key={range}
											value={range}
											sx={{
												px: 0.8,
												py: 0.35,
												textTransform: 'none',
												fontSize: '0.65rem',
												fontWeight: 700,
												color: '#66736D',
												'&.Mui-selected': {
													color: '#176B4D',
													bgcolor: '#DDEFE5',
													'&:hover': { bgcolor: '#D3E9DC' },
												},
											}}
										>
											{range}
										</ToggleButton>
									))}
								</ToggleButtonGroup>
							</Box>
						}
					>
						{historyTrends?.series?.length ? (
							<Box
								height="100%"
								width="100%"
								display="flex"
								flexDirection="column"
								overflow="hidden"
							>
								<Box flex={1} minHeight={0}>
									{displayedTrendSeries.length ? (
										<Box height="100%" position="relative">
											<CustomApexChart
												series={chartTrendSeries}
												type="line"
												colors={displayedTrendSeries.map(
													(series) => trendColors[trendSeries.indexOf(series)]
												)}
												xAxesType="category"
												categories={visibleTrendCategories.map(
													formatTimeCategory
												)}
												height="100%"
												meta={historyTrends?.meta}
												tickAmount={6}
												tooltipPointerGap={64}
												toolbarTargetId="stp-historical-trend-tools"
												customOptions={{
													chart: {
														parentHeightOffset: 0,
														toolbar: {
															show: true,
															tools: {
																download: true,
																selection: false,
																zoom: false,
																zoomin: false,
																zoomout: false,
																pan: false,
																reset: false,
															},
														},
													},
													legend: {
														show: true,
														position: 'bottom',
														horizontalAlign: 'left',
														offsetY: -4,
													},
													grid: {
														strokeDashArray: 4,
														padding: {
															top: -8,
															right: 16,
															bottom: -8,
															left: 16,
														},
													},
													xaxis: {
														title: { text: 'Time', offsetY: -16 },
														labels: {
															trim: false,
															hideOverlappingLabels: false,
															formatter: (value) => String(value ?? ''),
														},
													},
													yaxis: trendYAxes,
													responsive: [
														{
															breakpoint: 900,
															options: { xaxis: { tickAmount: 4 } },
														},
														{
															breakpoint: 600,
															options: {
																xaxis: {
																	tickAmount: 2,
																	labels: { rotate: -45, trim: false },
																},
															},
														},
													],
												}}
											/>
										</Box>
									) : (
										<NoDataFound
											message={
												availableTrendNames.length
													? 'Select a parameter to display its trend'
													: 'No data'
											}
										/>
									)}
								</Box>
							</Box>
						) : (
							<NoDataFound message="Waiting for live device data — readings appear automatically" />
						)}
					</CustomCard>
				</Grid>
				<Grid item xs={12} md={6} height={{ xs: 400, md: '100%' }}>
					<CustomCard
						title="Water Comparison"
						accentColor={getCategoricalColors(3)[2]}
					>
						{waterComparison?.series?.length ? (
							<Box height="100%" width="100%" overflow="hidden">
								<CustomApexChart
									series={waterComparison.series}
									type="bar"
									colors={getCategoricalColors(4)}
									xAxesType="category"
									categories={waterComparison.categories || []}
									height="100%"
									meta={waterComparison?.meta}
									customOptions={{ xaxis: { title: { text: 'Week' } } }}
								/>
							</Box>
						) : (
							<NoDataFound message="Waiting for live device data — readings appear automatically" />
						)}
					</CustomCard>
				</Grid>
			</Grid>
		</Box>
	);
};

export default STPDashboard;
