import {
	AdjustRounded,
	BarChartRounded,
	CalendarMonthRounded,
	ChevronRightRounded,
	CycloneRounded,
	DeviceThermostatRounded,
	DownloadForOfflineRounded,
	InfoOutlined,
	OpenInFullRounded,
	PowerSettingsNewRounded,
	SettingsRounded,
	TrendingUpRounded,
	TuneRounded,
} from '@mui/icons-material';
import {
	Alert,
	Box,
	Button,
	Chip,
	Grid,
	IconButton,
	Stack,
	Tooltip,
	Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import Papa from 'papaparse';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { getAhuErrorMessage } from '../../constants/ahuLogs';
import {
	AHU_DIAGRAM_STATES,
	AHU_MACHINE_LIST_POLL_MS,
	AHU_MODE_LABELS,
	AHU_VFD_LABELS,
	formatAhuTimestamp,
	getAhuDiagramState,
	getAhuStatusMeta,
	getAhuTemperatureZone,
} from '../../helpers/ahu';
import { api } from '../../helpers/api';
import { API_URLS } from '../../helpers/apiUrls';
import { getChartSeries } from '../../helpers/chartConfig';
import { formatNumber } from '../../helpers/formatters';
import { useAhuSlaves } from '../../hooks/useAhuSlaves';
import CustomApexChart from '../common/CustomApexChart';
import { CustomAutocomplete } from '../common/CustomAutocomplete';
import NoDataFound from '../common/errors/NoDataFound';
import { Loading } from '../common/Loading';
import { MACHINE_CARD_DESIGN } from '../common/machineCardDesign';
import PremiumModal from '../common/PremiumModal';

import AHUControlPanel from './AHUControlPanel';

const getMachineId = (machine) => machine?.id ?? machine?.slave_id;
const TREND_PARAMETER = 'sensor_temperature';
const TREND_HOURS = 24;
const SPARKLINE_MAX_POINTS = 96;
const isMissing = (value) => value === null || value === undefined;

const AHUMetric = ({ icon, label, value, color, change }) => {
	// null = no reading ~1h back (or the prior value was 0): show no delta.
	const hasChange = !isMissing(change) && Number.isFinite(Number(change));
	const numericChange = hasChange ? Number(change) : 0;
	const changeColor = !hasChange
		? '#64748B'
		: numericChange < 0
		  ? '#EF1745'
		  : '#16A34A';
	return (
		<Box
			sx={{
				position: 'relative',
				display: 'flex',
				alignItems: 'center',
				gap: 1,
				minWidth: 0,
				p: 1,
				border: '1px solid',
				borderColor: 'divider',
				borderRadius: MACHINE_CARD_DESIGN.sectionRadius,
				'&::before': {
					content: '""',
					position: 'absolute',
					left: 0,
					top: 8,
					bottom: 8,
					width: 4,
					borderRadius: '0 4px 4px 0',
					bgcolor: color,
				},
			}}
		>
			<Box
				sx={{
					width: 38,
					height: 38,
					display: 'grid',
					placeItems: 'center',
					borderRadius: '50%',
					color,
					bgcolor: alpha(color, 0.1),
					flexShrink: 0,
					'& svg': { fontSize: 22 },
				}}
			>
				{icon}
			</Box>
			<Box minWidth={0}>
				<Typography
					noWrap
					sx={{
						fontSize: MACHINE_CARD_DESIGN.metricLabelSize,
						color: 'text.secondary',
						fontWeight: 600,
					}}
				>
					{label}
				</Typography>
				<Typography
					noWrap
					sx={{ fontSize: '1rem', color: 'text.primary', fontWeight: 800 }}
				>
					{value}
				</Typography>
				<Box
					sx={{
						display: 'inline-flex',
						alignItems: 'center',
						gap: 0.35,
						mt: 0.25,
						px: 0.6,
						py: 0.2,
						borderRadius: 1,
						bgcolor: alpha(changeColor, 0.09),
					}}
				>
					{hasChange && (
						<TrendingUpRounded
							sx={{
								color: changeColor,
								fontSize: 13,
								transform: numericChange < 0 ? 'rotate(180deg)' : 'none',
							}}
						/>
					)}
					<Typography
						sx={{
							color: changeColor,
							fontSize: MACHINE_CARD_DESIGN.helperSize,
							fontWeight: 800,
						}}
					>
						{hasChange
							? `${numericChange >= 0 ? '+' : ''}${formatNumber(
									numericChange,
									1,
									{ fallback: '0.0' }
							  )}%`
							: '—'}
					</Typography>
					<Typography
						sx={{
							color: 'text.secondary',
							fontSize: MACHINE_CARD_DESIGN.helperSize,
						}}
					>
						vs. last hour
					</Typography>
				</Box>
			</Box>
		</Box>
	);
};

// Not computed by the backend: derived from sensor vs setpoint, using the
// same ±3 °C edge as the backend's HIGH_TEMP status (see helpers/ahu.js).
const AHUTemperatureRange = ({ machine }) => {
	const { zone, percent, min, max } = getAhuTemperatureZone(
		machine?.sensor_temperature,
		machine?.set_temperature
	);
	const zoneLabel = zone
		? zone === 'OPTIMAL'
			? 'OPTIMAL'
			: `${zone} ZONE`
		: 'NO DATA';
	const zoneColor = !zone
		? 'default'
		: zone === 'OPTIMAL'
		  ? 'success'
		  : 'warning';

	return (
		<Box
			sx={{
				p: 1,
				border: '1px solid',
				borderColor: 'divider',
				borderRadius: MACHINE_CARD_DESIGN.sectionRadius,
			}}
		>
			<Stack
				direction="row"
				alignItems="center"
				justifyContent="space-between"
				spacing={1}
			>
				<Stack direction="row" alignItems="center" spacing={0.75} minWidth={0}>
					<BarChartRounded sx={{ color: 'success.main', fontSize: 27 }} />
					<Box minWidth={0}>
						<Typography sx={{ fontSize: '0.75rem', fontWeight: 800 }}>
							Temperature Control Range
						</Typography>
						<Typography
							noWrap
							sx={{
								fontSize: MACHINE_CARD_DESIGN.helperSize,
								color: 'text.secondary',
							}}
						>
							{zone
								? `RA temperature vs setpoint (${formatNumber(
										min,
										0
								  )}–${formatNumber(max, 0)} °C)`
								: 'Needs both an RA reading and a setpoint'}
						</Typography>
					</Box>
				</Stack>
				<Stack direction="row" alignItems="center" spacing={0.5}>
					<Chip
						label={zoneLabel}
						size="small"
						color={zoneColor}
						sx={{
							height: 22,
							fontSize: MACHINE_CARD_DESIGN.statusSize,
							fontWeight: 800,
						}}
					/>
					<InfoOutlined color="primary" sx={{ fontSize: 17 }} />
				</Stack>
			</Stack>
			<Box
				sx={{
					position: 'relative',
					height: 8,
					mt: 0.9,
					borderRadius: 99,
					background:
						'linear-gradient(90deg,#1976ed,#00b85d 30%,#ffd323 55%,#ff7b00 76%,#e71832)',
					'&::after': {
						content: '""',
						display: percent === null ? 'none' : 'block',
						position: 'absolute',
						left: `${percent ?? 0}%`,
						top: '50%',
						width: 18,
						height: 18,
						borderRadius: '50%',
						bgcolor: 'background.paper',
						border: '3px solid #ef6c00',
						boxShadow: 1,
						transform: 'translate(-50%,-50%)',
					},
				}}
			/>
			<Box
				sx={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', mt: 0.5 }}
			>
				{[
					['COOL', 'Lower temperature', 'left'],
					['OPTIMAL', 'Target operating range', 'center'],
					['WARM', 'Higher temperature', 'right'],
				].map(([label, caption, align]) => (
					<Box key={label} textAlign={align}>
						<Typography
							sx={{
								fontSize: MACHINE_CARD_DESIGN.helperSize,
								color: 'text.secondary',
								fontWeight: 800,
								lineHeight: 1.1,
							}}
						>
							{label}
						</Typography>
						<Typography
							sx={{
								fontSize: '0.55rem',
								color: 'text.disabled',
								fontStyle: 'italic',
								lineHeight: 1.1,
							}}
						>
							{caption}
						</Typography>
					</Box>
				))}
			</Box>
		</Box>
	);
};

// Evenly thins a long series for the small card sparkline (the full series
// is in the expanded trend modal).
const thinPoints = (points, maxPoints) => {
	if (points.length <= maxPoints) {
		return points;
	}
	const step = (points.length - 1) / (maxPoints - 1);
	return Array.from(
		{ length: maxPoints },
		(_, index) => points[Math.round(index * step)]
	);
};

const AHUInlineTrend = ({ machineId, currentValue, onExpand }) => {
	const [trend, setTrend] = useState([]);

	// Keyed on the id, not the machine object: the list re-polls every 30s
	// and must not refetch every card's 24h trend each time.
	useEffect(() => {
		if (isMissing(machineId)) {
			return undefined;
		}
		let active = true;
		api
			.get(
				API_URLS.AHU_MACHINE_LIST_TREND(machineId, TREND_PARAMETER, TREND_HOURS)
			)
			.then((response) => {
				if (!active) {
					return;
				}
				// Points sit at `data.data`; nulls are already filtered server-side.
				const rows = (response?.data?.data || []).filter((point) =>
					Number.isFinite(Number(point?.value))
				);
				setTrend(thinPoints(rows, SPARKLINE_MAX_POINTS));
			})
			.catch(() => active && setTrend([]));
		return () => {
			active = false;
		};
	}, [machineId]);

	const points = useMemo(
		() => trend.map((point) => Number(point.value)),
		[trend]
	);
	const xLabels = useMemo(() => {
		if (trend.length < 2) {
			return [];
		}
		return [0, 1 / 3, 2 / 3, 1].map((fraction) =>
			formatAhuTimestamp(
				trend[Math.round(fraction * (trend.length - 1))]?.timestamp,
				'hh:mm a'
			).toLowerCase()
		);
	}, [trend]);

	const min = points.length ? Math.min(...points) : 0;
	const max = points.length ? Math.max(...points) : 1;
	const polyline = points
		.map((point, index) => {
			const x = points.length > 1 ? (index / (points.length - 1)) * 300 : 150;
			const y = 52 - ((point - min) / (max - min || 1)) * 42;
			return `${x},${y}`;
		})
		.join(' ');
	const areaPoints = points.length > 1 ? `0,60 ${polyline} 300,60` : '';
	const yLabels = points.length
		? [max, (max + min) / 2, min].map((value) => formatNumber(value, 1))
		: [];

	return (
		<Box
			sx={{
				p: 1,
				border: '1px solid',
				borderColor: 'divider',
				borderRadius: MACHINE_CARD_DESIGN.sectionRadius,
			}}
		>
			<Stack direction="row" alignItems="center">
				<Stack direction="row" alignItems="center" spacing={0.5}>
					<TrendingUpRounded color="success" sx={{ fontSize: 18 }} />
					<Typography sx={{ fontSize: '0.75rem', fontWeight: 800 }}>
						RA Temperature Trend
					</Typography>
					<Typography
						sx={{
							fontSize: MACHINE_CARD_DESIGN.helperSize,
							color: 'text.secondary',
						}}
					>
						(Last 24 Hours)
					</Typography>
				</Stack>
				<Tooltip title="Expand trend">
					<IconButton
						size="small"
						onClick={onExpand}
						sx={{ ml: 'auto', p: 0.25 }}
						aria-label="Expand RA temperature trend"
					>
						<OpenInFullRounded sx={{ fontSize: 15 }} />
					</IconButton>
				</Tooltip>
			</Stack>
			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: '1fr auto',
					gap: 1,
					alignItems: 'center',
					mt: 0.5,
				}}
			>
				<Box
					sx={{ display: 'grid', gridTemplateColumns: '26px 1fr', minWidth: 0 }}
				>
					<Stack justifyContent="space-between" sx={{ height: 62, py: 0.25 }}>
						{yLabels.map((label, index) => (
							<Typography
								key={index}
								sx={{
									fontSize: '0.5rem',
									color: 'text.secondary',
									lineHeight: 1,
								}}
							>
								{label}
							</Typography>
						))}
					</Stack>
					<Box minWidth={0}>
						<Box sx={{ height: 62 }}>
							{points.length > 1 ? (
								<Box
									component="svg"
									viewBox="0 0 300 60"
									preserveAspectRatio="none"
									sx={{ width: '100%', height: '100%' }}
									aria-label="RA temperature trend for the last 24 hours"
								>
									{[12, 30, 48].map((y) => (
										<line
											key={y}
											x1="0"
											y1={y}
											x2="300"
											y2={y}
											stroke="#cbd5e1"
											strokeDasharray="5 5"
											strokeWidth="1"
										/>
									))}
									<polygon points={areaPoints} fill={alpha('#16A34A', 0.15)} />
									<polyline
										points={polyline}
										fill="none"
										stroke="#16A34A"
										strokeWidth="3"
										strokeLinejoin="round"
										strokeLinecap="round"
									/>
								</Box>
							) : (
								<Box height="100%" display="grid" sx={{ placeItems: 'center' }}>
									<Typography
										sx={{
											fontSize: MACHINE_CARD_DESIGN.helperSize,
											color: 'text.secondary',
										}}
									>
										No trend readings available
									</Typography>
								</Box>
							)}
						</Box>
						<Stack direction="row" justifyContent="space-between">
							{xLabels.map((label, index) => (
								<Typography
									key={index}
									sx={{ fontSize: '0.48rem', color: 'text.secondary' }}
								>
									{label}
								</Typography>
							))}
						</Stack>
					</Box>
				</Box>
				<Box
					sx={{
						minWidth: 70,
						py: 0.8,
						px: 1,
						textAlign: 'center',
						borderRadius: 1.5,
						color: 'success.dark',
						bgcolor: (theme) => alpha(theme.palette.success.main, 0.1),
					}}
				>
					<Typography sx={{ fontSize: '1rem', fontWeight: 900 }}>
						{formatNumber(currentValue, 1, { fallback: '-' })} °C
					</Typography>
					<Typography
						sx={{
							fontSize: MACHINE_CARD_DESIGN.helperSize,
							color: 'text.secondary',
						}}
					>
						Now
					</Typography>
				</Box>
			</Box>
		</Box>
	);
};

const AHUOperatingStatus = ({ machine }) => {
	const items = [
		{
			label: 'Setpoint',
			value: isMissing(machine?.set_temperature)
				? '-'
				: `${formatNumber(machine.set_temperature, 1, { fallback: '-' })} °C`,
			icon: <AdjustRounded />,
			color: '#2563EB',
		},
		{
			label: 'AHU Mode',
			value: AHU_MODE_LABELS[machine?.ahu_mode] || machine?.ahu_mode || '-',
			icon: <SettingsRounded />,
			color: '#7C3AED',
		},
		{
			label: 'AHU Status',
			value: AHU_VFD_LABELS[machine?.ahu_status] || machine?.ahu_status || '-',
			caption:
				machine?.ahu_status === 'ON'
					? 'Unit is running'
					: machine?.ahu_status === 'OFF'
					  ? 'Unit is stopped'
					  : 'Not reported yet',
			icon: <PowerSettingsNewRounded />,
			color: machine?.ahu_status === 'ON' ? '#16A34A' : '#E11D48',
		},
	];
	return (
		<Box
			sx={{
				display: 'grid',
				gridTemplateColumns: 'repeat(3,minmax(0,1fr))',
				gap: 0.75,
			}}
		>
			{items.map((item) => (
				<Stack
					key={item.label}
					direction="row"
					alignItems="center"
					spacing={0.6}
					minWidth={0}
					sx={{
						pl: item.label === 'Setpoint' ? 0 : 0.75,
						borderLeft: item.label === 'Setpoint' ? 0 : '1px solid',
						borderColor: 'divider',
					}}
				>
					<Box
						sx={{
							width: 30,
							height: 30,
							display: 'grid',
							placeItems: 'center',
							borderRadius: '50%',
							color: item.color,
							bgcolor: alpha(item.color, 0.1),
							flexShrink: 0,
							'& svg': { fontSize: 18 },
						}}
					>
						{item.icon}
					</Box>
					<Box minWidth={0}>
						<Typography
							noWrap
							sx={{
								fontSize: MACHINE_CARD_DESIGN.helperSize,
								color: 'text.secondary',
							}}
						>
							{item.label}
						</Typography>
						<Typography
							noWrap
							sx={{
								fontSize: MACHINE_CARD_DESIGN.metricValueSize,
								fontWeight: 800,
								color: item.color,
							}}
						>
							{item.value}
						</Typography>
						{item.caption ? (
							<Typography
								noWrap
								sx={{
									fontSize: '0.52rem',
									color: 'text.secondary',
									lineHeight: 1.1,
								}}
							>
								{item.caption}
							</Typography>
						) : null}
					</Box>
				</Stack>
			))}
		</Box>
	);
};

const AHUCard = ({ machine, onOpenTrend, onOpenControl }) => {
	const isOnline = machine?.status !== 'OFFLINE';
	const { label: statusLabel, color: statusColor } = getAhuStatusMeta(
		machine?.status
	);
	const raTemperature = machine?.sensor_temperature;
	// Rendered as received: the API value is not guaranteed to be 0–100.
	const actuatorPercentage = machine?.actuator_percentage;
	const diagram = AHU_DIAGRAM_STATES[getAhuDiagramState(machine)];

	return (
		<Box
			sx={{
				width: '100%',
				minWidth: 0,
				p: 1.5,
				display: 'flex',
				flexDirection: 'column',
				gap: 1.25,
				border: '1px solid',
				borderColor: (theme) => alpha(theme.palette.primary.main, 0.14),
				borderRadius: MACHINE_CARD_DESIGN.cardRadius,
				bgcolor: 'background.paper',
				boxShadow: '0 12px 30px rgba(37,69,111,.10)',
			}}
		>
			<Box
				sx={{
					display: 'flex',
					position: 'relative',
					alignItems: 'center',
					gap: 1,
					minWidth: 0,
					p: 1,
					pb: 2.5,
					border: '1px solid',
					borderColor: alpha(statusColor, 0.35),
					borderRadius: MACHINE_CARD_DESIGN.sectionRadius,
					background: `linear-gradient(115deg, ${alpha(
						statusColor,
						0.12
					)}, ${alpha(statusColor, 0.025)})`,
					'&::after': {
						content: '""',
						position: 'absolute',
						right: 62,
						bottom: 0,
						width: 110,
						height: 42,
						opacity: 0.35,
						backgroundImage: `radial-gradient(${statusColor} 1px, transparent 1px)`,
						backgroundSize: '8px 8px',
					},
				}}
			>
				<Box
					sx={{
						width: 48,
						height: 48,
						display: 'grid',
						placeItems: 'center',
						borderRadius: '50%',
						bgcolor: 'background.paper',
						color: 'primary.main',
						boxShadow: 1,
						flexShrink: 0,
					}}
				>
					<Box
						sx={{
							position: 'relative',
							display: 'grid',
							placeItems: 'center',
							'&::before, &::after': {
								content: '""',
								position: 'absolute',
								top: '50%',
								width: 4,
								height: 23,
								borderRadius: 4,
								bgcolor: 'text.secondary',
								transform: 'translateY(-50%)',
							},
							'&::before': { left: -7 },
							'&::after': { right: -7 },
						}}
					>
						<CycloneRounded sx={{ fontSize: 31, color: 'text.secondary' }} />
					</Box>
				</Box>
				<Box sx={{ minWidth: 0, flex: 1 }}>
					<Typography
						noWrap
						sx={{ fontSize: MACHINE_CARD_DESIGN.titleSize, fontWeight: 800 }}
					>
						{machine?.name || machine?.slave_name || 'AHU'}
					</Typography>
					<Stack
						direction="row"
						alignItems="center"
						spacing={0.5}
						mt={0.4}
						color="text.secondary"
					>
						<CalendarMonthRounded sx={{ fontSize: 14 }} />
						<Typography
							noWrap
							sx={{
								fontSize: MACHINE_CARD_DESIGN.helperSize,
								fontWeight: 600,
							}}
						>
							{isOnline ? '' : 'Last seen '}
							{formatAhuTimestamp(machine?.last_updated) || '-'}
						</Typography>
					</Stack>
					<Typography
						noWrap
						sx={{
							mt: 0.35,
							fontSize: '0.55rem',
							color: 'text.secondary',
							letterSpacing: '0.14em',
						}}
					>
						REAL-TIME MONITORING · HW ID: {machine?.device_uid || '-'}
					</Typography>
				</Box>
				<Stack
					direction="row"
					alignItems="center"
					spacing={0.55}
					sx={{
						px: 0.8,
						py: 0.4,
						borderRadius: 99,
						color: statusColor,
						bgcolor: alpha(statusColor, 0.08),
						border: `1px solid ${alpha(statusColor, 0.35)}`,
					}}
				>
					<Box
						sx={{
							width: 8,
							height: 8,
							borderRadius: '50%',
							bgcolor: statusColor,
						}}
					/>
					<Typography
						sx={{ fontSize: MACHINE_CARD_DESIGN.statusSize, fontWeight: 900 }}
					>
						{statusLabel}
					</Typography>
				</Stack>
				<Typography
					sx={{
						position: 'absolute',
						right: 10,
						bottom: 6,
						zIndex: 1,
						fontSize: '0.5rem',
						color: 'text.secondary',
						fontWeight: 700,
						letterSpacing: '0.14em',
					}}
				>
					SMART · CONTROLLED · EFFICIENT
				</Typography>
			</Box>

			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
					gap: 1,
				}}
			>
				<AHUMetric
					icon={<DeviceThermostatRounded />}
					label="RA Temperature (PT1000)"
					value={`${formatNumber(raTemperature, 2, { fallback: '-' })} °C`}
					color="#16A34A"
					change={machine?.sensor_temperature_change_pct}
				/>
				<AHUMetric
					icon={<SettingsRounded />}
					label="Actuator Status"
					value={
						isMissing(actuatorPercentage)
							? '-'
							: `${formatNumber(actuatorPercentage, 1, { fallback: '-' })}%`
					}
					color="#7C3AED"
					change={machine?.actuator_percentage_change_pct}
				/>
			</Box>

			<Box
				sx={{
					height: { xs: 150, sm: 175, xl: 190 },
					display: 'flex',
					flexDirection: 'column',
					gap: 0.5,
					py: 0.5,
					overflow: 'hidden',
				}}
			>
				<Box
					component="img"
					src={diagram.image}
					alt={`${machine?.name || 'AHU'} airflow diagram`}
					sx={{
						flex: 1,
						minHeight: 0,
						width: '100%',
						objectFit: 'contain',
						objectPosition: 'center',
					}}
				/>
				{/* <Stack
					direction="row"
					alignItems="center"
					spacing={0.75}
					minWidth={0}
					role="status"
				>
					<Box
						sx={{
							width: 8,
							height: 8,
							borderRadius: '50%',
							bgcolor: diagram.color,
							flexShrink: 0,
						}}
					/>
					<Typography
						noWrap
						title={diagram.message}
						sx={{
							fontSize: MACHINE_CARD_DESIGN.helperSize,
							color: 'text.secondary',
						}}
					>
						{diagram.message}
					</Typography>
				</Stack> */}
			</Box>

			<AHUTemperatureRange machine={machine} />
			<AHUInlineTrend
				machineId={getMachineId(machine)}
				currentValue={raTemperature}
				onExpand={() => onOpenTrend(machine)}
			/>
			<AHUOperatingStatus machine={machine} />
			<Button
				onClick={() => onOpenControl(machine)}
				fullWidth
				variant="contained"
				color={isOnline ? 'success' : 'error'}
				startIcon={<TuneRounded />}
				endIcon={<ChevronRightRounded />}
				sx={{
					mt: 'auto',
					minHeight: 36,
					borderRadius: 1.5,
					fontSize: MACHINE_CARD_DESIGN.actionSize,
					fontWeight: 800,
					background: isOnline
						? 'linear-gradient(105deg,#0AA653 0%,#16C568 100%)'
						: 'linear-gradient(105deg,#F2184B 0%,#FF5A24 100%)',
					'& .MuiButton-endIcon': { position: 'absolute', right: 12 },
				}}
			>
				Control AHU
			</Button>
		</Box>
	);
};

const AHUTrend = ({ machine }) => {
	const [data, setData] = useState([]);
	const [unit, setUnit] = useState('°C');
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		let active = true;
		const load = async () => {
			try {
				setLoading(true);
				const response = await api.get(
					API_URLS.AHU_MACHINE_LIST_TREND(
						getMachineId(machine),
						TREND_PARAMETER,
						TREND_HOURS
					)
				);
				if (active) {
					setData(response?.data?.data || []);
					setUnit(response?.meta?.unit || '°C');
				}
			} catch (error) {
				console.error('AHU trend API failed:', error);
				if (active) {
					setData([]);
				}
			} finally {
				if (active) {
					setLoading(false);
				}
			}
		};
		load();
		return () => {
			active = false;
		};
	}, [machine]);

	if (loading) {
		return <Loading />;
	}
	if (!data.length) {
		return <NoDataFound message="No AHU trend readings available" />;
	}

	return (
		<Box height={420}>
			<CustomApexChart
				series={getChartSeries(data, {
					actual: 'value',
					actualLabel: `RA Temperature (${unit})`,
				})}
				type="line"
				colors={['#16A34A']}
				xAxesType="datetime"
				height="100%"
			/>
		</Box>
	);
};

const downloadMachines = (machines) => {
	const csv = Papa.unparse(
		machines.map((machine) => ({
			Name: machine?.name || 'AHU',
			'HW ID': machine?.device_uid ?? '',
			Status: machine?.status || 'N/A',
			'RA Temperature (°C)': machine?.sensor_temperature ?? '',
			'Actuator (%)': machine?.actuator_percentage ?? '',
			'Setpoint (°C)': machine?.set_temperature ?? '',
			'AHU Mode': machine?.ahu_mode ?? '',
			'AHU Status': machine?.ahu_status ?? '',
			'Last Updated (IST)': machine?.last_updated ?? '',
		}))
	);
	const url = URL.createObjectURL(
		new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' })
	);
	const link = document.createElement('a');
	link.href = url;
	link.download = `AHU_machine_list_${new Date()
		.toISOString()
		.slice(0, 10)}.csv`;
	document.body.appendChild(link);
	link.click();
	link.remove();
	URL.revokeObjectURL(url);
};

const AHUMachineList = () => {
	const { slaveOptions } = useAhuSlaves();
	const [machineListData, setMachineListData] = useState(null);
	const [selectedSlaveId, setSelectedSlaveId] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [trendMachine, setTrendMachine] = useState(null);
	const [controlMachineId, setControlMachineId] = useState(null);
	const requestIdRef = useRef(0);

	// `silent` refreshes (polling, after a command ACK) keep the grid on
	// screen instead of swapping it for the loader.
	const loadMachines = useCallback(async ({ silent = false } = {}) => {
		const requestId = ++requestIdRef.current;
		if (!silent) {
			setLoading(true);
		}
		try {
			const response = await api.get(API_URLS.AHU_MACHINE_LIST_DATA);
			if (requestId !== requestIdRef.current) {
				return;
			}
			if (!response?.success) {
				throw { data: response };
			}
			setMachineListData(response.data);
			setError(null);
		} catch (err) {
			if (requestId !== requestIdRef.current) {
				return;
			}
			console.error('AHU machine list fetch failed:', err);
			// A failed background refresh keeps the last good data on screen.
			if (!silent) {
				setMachineListData(null);
			}
			setError(getAhuErrorMessage(err, 'Unable to load AHU machines.'));
		} finally {
			if (!silent && requestId === requestIdRef.current) {
				setLoading(false);
			}
		}
	}, []);

	useEffect(() => {
		loadMachines();
		const timer = setInterval(() => {
			// No push channel yet, so the grid polls; skip while the tab is hidden.
			if (document.visibilityState === 'visible') {
				loadMachines({ silent: true });
			}
		}, AHU_MACHINE_LIST_POLL_MS);
		return () => clearInterval(timer);
	}, [loadMachines]);

	const handleCommandAcked = useCallback(
		() => loadMachines({ silent: true }),
		[loadMachines]
	);

	const machines = machineListData?.machines || [];
	const filteredMachines = useMemo(
		() =>
			selectedSlaveId === null || selectedSlaveId === undefined
				? machines
				: machines.filter(
						(machine) =>
							String(getMachineId(machine)) === String(selectedSlaveId)
				  ),
		[machines, selectedSlaveId]
	);
	// Looked up by id so the panel always sees the latest polled values.
	const controlMachine = useMemo(
		() =>
			isMissing(controlMachineId)
				? null
				: machines.find(
						(machine) =>
							String(getMachineId(machine)) === String(controlMachineId)
				  ) || null,
		[machines, controlMachineId]
	);

	return (
		<Box
			sx={{
				height: '100%',
				display: 'flex',
				flexDirection: 'column',
				minHeight: 0,
			}}
		>
			<Stack
				direction="row"
				alignItems="center"
				justifyContent="space-between"
				spacing={1}
				pb={1}
				borderBottom="1px solid"
				borderColor="divider"
			>
				<Box sx={{ width: { xs: '100%', sm: 300 } }}>
					<CustomAutocomplete
						options={slaveOptions}
						value={selectedSlaveId ?? ''}
						onChange={(option) => setSelectedSlaveId(option?.value ?? null)}
						label="Search AHU devices..."
						size="small"
					/>
				</Box>
				<Tooltip title="Download report">
					<span>
						<IconButton
							color="primary"
							disabled={!filteredMachines.length || loading}
							onClick={() => downloadMachines(filteredMachines)}
						>
							<DownloadForOfflineRounded />
						</IconButton>
					</span>
				</Tooltip>
			</Stack>

			<Box sx={{ flex: 1, minHeight: 0, overflow: 'auto', pt: 1.5 }}>
				{error && !loading && (
					<Alert severity="error" sx={{ mb: 1.5 }}>
						{error}
					</Alert>
				)}
				{loading ? (
					<Loading />
				) : filteredMachines.length ? (
					<Grid container spacing={2} alignItems="stretch">
						{filteredMachines.map((machine) => (
							<Grid
								item
								xs={12}
								md={6}
								xl={6}
								key={getMachineId(machine)}
								sx={{ display: 'flex' }}
							>
								<AHUCard
									machine={machine}
									onOpenTrend={setTrendMachine}
									onOpenControl={(item) =>
										setControlMachineId(getMachineId(item))
									}
								/>
							</Grid>
						))}
					</Grid>
				) : (
					<NoDataFound message="No AHU machines available" />
				)}
			</Box>

			<PremiumModal
				open={Boolean(trendMachine)}
				onClose={() => setTrendMachine(null)}
				title={`${trendMachine?.name || 'AHU'} - RA Temperature Trend (24h)`}
				confirmText={null}
				cancelText={null}
				type="chart"
			>
				{trendMachine ? <AHUTrend machine={trendMachine} /> : null}
			</PremiumModal>

			<PremiumModal
				open={Boolean(controlMachine)}
				onClose={() => setControlMachineId(null)}
				title="Control AHU"
				subtitle={
					controlMachine
						? `${controlMachine.name || 'AHU'} · HW ID ${
								controlMachine.device_uid || '-'
						  }`
						: null
				}
				maxWidth={500}
				confirmText={null}
				cancelText={null}
			>
				{controlMachine ? (
					<AHUControlPanel
						key={getMachineId(controlMachine)}
						machine={controlMachine}
						onAcked={handleCommandAcked}
						onClose={() => setControlMachineId(null)}
					/>
				) : null}
			</PremiumModal>
		</Box>
	);
};

export default AHUMachineList;
