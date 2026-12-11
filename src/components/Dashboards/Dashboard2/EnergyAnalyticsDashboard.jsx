import {
	ApartmentOutlined,
	BarChartRounded,
	CalendarTodayOutlined,
	DownloadRounded,
	EnergySavingsLeafRounded,
	EqualizerRounded,
	ErrorRounded,
	LayersOutlined,
	LightbulbOutlined,
	MemoryOutlined,
	MonitorHeartRounded,
	ScaleOutlined,
	SpeedRounded,
	StorageRounded,
	TrendingUpRounded,
	WarningAmberRounded,
	BoltRounded,
} from '@mui/icons-material';
import {
	Box,
	Button,
	Card,
	FormControl,
	Grid,
	InputLabel,
	MenuItem,
	Select,
	ToggleButton,
	ToggleButtonGroup,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useState } from 'react';
import Chart from 'react-apexcharts';

import {
	cost,
	dates,
	days,
	demand,
	energy,
	equipment,
	insights,
	kpis,
	previousEnergy,
	sources,
} from './energyAnalyticsMockData';

const icons = [
	BoltRounded,
	StorageRounded,
	SpeedRounded,
	EnergySavingsLeafRounded,
	ScaleOutlined,
];
const insightIcons = [
	EnergySavingsLeafRounded,
	TrendingUpRounded,
	WarningAmberRounded,
];
const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });
const getChartDefaults = (palette) => ({
	chart: {
		toolbar: { show: false },
		animations: { enabled: false },
		fontFamily: 'inherit',
		foreColor: palette.text.secondary,
		zoom: { enabled: false },
	},
	dataLabels: { enabled: false },
	legend: { show: false },
});

const getAxisStyle = (palette) => ({
	colors: palette.text.secondary,
	fontSize: '10px',
});

const getCartesianOptions = (palette) => ({
	...getChartDefaults(palette),
	grid: {
		borderColor: palette.divider,
		strokeDashArray: 2,
		padding: { left: 5, right: 8 },
	},
	xaxis: {
		categories: days,
		labels: { style: getAxisStyle(palette), trim: false },
		axisTicks: { show: false },
		axisBorder: { color: palette.divider },
		tooltip: { enabled: false },
	},
	tooltip: { theme: palette.mode, shared: true, intersect: false },
	stroke: { curve: 'smooth', width: 2 },
});

const fade = {
	type: 'gradient',
	gradient: {
		shadeIntensity: 0,
		opacityFrom: 0.26,
		opacityTo: 0.025,
		stops: [0, 100],
	},
};

const axis = (palette, title, max, tickAmount, format, opposite = false) => ({
	min: 0,
	max,
	tickAmount,
	opposite,
	title: {
		text: title,
		style: { color: palette.text.secondary, fontSize: '10px', fontWeight: 500 },
	},
	labels: { style: getAxisStyle(palette), formatter: format },
});

const cardSx = { minWidth: 0, borderRadius: 3, bgcolor: 'background.paper' };
const listSx = { listStyle: 'none', p: 0, m: 0 };
const headingSx = { m: 0, fontSize: 14, lineHeight: 1.25 };
const subtitleSx = { m: 0, mt: '1px', color: 'text.secondary', fontSize: 10 };

const IconTile = ({ icon: Icon, tone }) => (
	<Box
		component="span"
		aria-hidden="true"
		sx={({ palette }) => ({
			display: 'inline-grid',
			placeItems: 'center',
			flexShrink: 0,
			width: 29,
			height: 29,
			borderRadius: 2,
			color:
				tone === 'primary'
					? palette.primary.contrastText
					: palette.energyAnalytics[tone],
			bgcolor:
				tone === 'primary'
					? palette.primary.main
					: alpha(palette.energyAnalytics[tone], 0.12),
			'& svg': { fontSize: 19 },
		})}
	>
		<Icon />
	</Box>
);

const Filter = ({ icon: Icon, label, value }) => {
	const labelId = 'energy-filter-' + label.toLowerCase().replaceAll(' ', '-');
	return (
		<FormControl size="small">
			<InputLabel id={labelId}>{label}</InputLabel>
			<Select
				labelId={labelId}
				label={label}
				defaultValue={value}
				startAdornment={
					<Icon
						aria-hidden="true"
						sx={{ mr: 1, fontSize: 17, color: 'text.secondary' }}
					/>
				}
				sx={{ fontSize: 12 }}
			>
				<MenuItem value={value}>{value}</MenuItem>
			</Select>
		</FormControl>
	);
};

const exportCsv = () => {
	const rows = days.map((day, index) => [
		day + ' 2026',
		energy[index],
		previousEnergy[index],
		demand[index],
		cost[index],
	]);
	const csv = [
		[
			'Date',
			'Energy (kWh)',
			'Previous energy (kWh)',
			'Demand (kW)',
			'Cost (INR)',
		],
		...rows,
	]
		.map((row) => row.join(','))
		.join('\r\n');
	const url = URL.createObjectURL(
		new Blob([csv], { type: 'text/csv;charset=utf-8' })
	);
	const link = document.createElement('a');
	link.href = url;
	link.download = 'energy-analytics-2026-12-02-to-2026-12-08.csv';
	link.click();
	window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const KpiCard = ({ kpi, icon }) => {
	const { palette } = useTheme();
	const chartDefaults = getChartDefaults(palette);
	return (
		<Card
			component="article"
			variant="outlined"
			sx={{ ...cardSx, p: 1.25, height: '100%' }}
		>
			<Box
				component="h2"
				sx={{
					...headingSx,
					display: 'flex',
					alignItems: 'center',
					gap: 1,
					fontSize: 12,
				}}
			>
				<IconTile icon={icon} tone={kpi.tone} />
				{kpi.title}
			</Box>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: 0.5,
					minHeight: 35,
					fontSize: 'clamp(16px, 1.65cqw, 24px)',
					fontWeight: 800,
					whiteSpace: 'nowrap',
					color: kpi.tone === 'red' ? 'energyAnalytics.red' : 'text.primary',
					'& small': { fontSize: '0.56em' },
				}}
			>
				<div>
					{kpi.value}
					{kpi.unit && <small> {kpi.unit}</small>}
				</div>
				<Box
					sx={{ flex: kpi.badge ? '0 1 22%' : '0 1 32%', minWidth: 0 }}
					aria-hidden="true"
				>
					<Chart
						type="area"
						height={32}
						options={{
							...chartDefaults,
							chart: { ...chartDefaults.chart, sparkline: { enabled: true } },
							colors: [palette.energyAnalytics[kpi.tone]],
							stroke: { width: 1.6, curve: 'smooth' },
							fill: fade,
							tooltip: { enabled: false },
						}}
						series={[{ data: kpi.spark }]}
					/>
				</Box>
				{kpi.badge && (
					<Box
						component="span"
						sx={{
							display: 'inline-flex',
							alignItems: 'center',
							gap: 0.5,
							px: 0.75,
							py: 0.5,
							borderRadius: 5,
							bgcolor: (theme) =>
								alpha(theme.palette.energyAnalytics.red, 0.12),
							fontSize: 10,
						}}
					>
						<ErrorRounded sx={{ fontSize: 11 }} />
						{kpi.badge}
					</Box>
				)}
			</Box>
			<Box component="p" sx={subtitleSx}>
				<Box
					component="strong"
					sx={{
						color:
							kpi.changeTone === 'negative'
								? 'energyAnalytics.red'
								: 'energyAnalytics.green',
					}}
				>
					{kpi.change}
				</Box>{' '}
				{kpi.comparison}
			</Box>
		</Card>
	);
};

const Panel = ({ title, subtitle, icon, tone = 'blue', action, children }) => (
	<Card
		component="section"
		variant="outlined"
		aria-label={title}
		sx={{ ...cardSx, display: 'flex', flexDirection: 'column', p: 1.25 }}
	>
		<Box
			component="header"
			sx={{
				display: 'flex',
				alignItems: 'flex-start',
				flexWrap: 'wrap',
				gap: 1,
				minHeight: 30,
			}}
		>
			<IconTile icon={icon} tone={tone} />
			<Box>
				<Box component="h2" sx={headingSx}>
					{title}
				</Box>
				{subtitle && (
					<Box component="p" sx={subtitleSx}>
						{subtitle}
					</Box>
				)}
			</Box>
			{action}
		</Box>
		{children}
	</Card>
);

const Legend = ({ items }) => (
	<Box
		component="ul"
		sx={{
			...listSx,
			mt: 'auto',
			display: 'flex',
			flexWrap: 'wrap',
			justifyContent: 'center',
			gap: '5px 16px',
			color: 'text.secondary',
			fontSize: 10,
		}}
	>
		{items.map(([label, color, style]) => (
			<Box
				component="li"
				key={label}
				sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}
			>
				<Box
					component="span"
					sx={{
						position: 'relative',
						width: style === 'bar' ? 12 : 16,
						borderTop: 2,
						borderTopStyle: style === 'dashed' ? 'dashed' : 'solid',
						borderColor: color,
						...(style === 'bar' && {
							height: 8,
							bgcolor: color,
							borderRadius: 0.5,
						}),
						...(style === 'marker' && {
							'&::after': {
								content: '""',
								position: 'absolute',
								top: -4,
								left: 5,
								width: 6,
								height: 6,
								border: 1,
								borderColor: color,
								borderRadius: '50%',
								bgcolor: 'background.paper',
							},
						}),
					}}
				/>
				{label}
			</Box>
		))}
	</Box>
);

const EnergyTrend = () => {
	const { palette } = useTheme();
	const { orange, comparison } = palette.energyAnalytics;
	const cartesian = getCartesianOptions(palette);
	const [period, setPeriod] = useState('This Period');
	const thisPeriod = period === 'This Period';
	const options = {
		...cartesian,
		colors: [orange, comparison],
		stroke: {
			...cartesian.stroke,
			width: thisPeriod ? [2, 1.4] : [1.4, 2],
			dashArray: [0, 4],
		},
		fill: { ...fade, type: ['gradient', 'solid'], opacity: 1 },
		yaxis: axis(palette, 'Energy (kWh)', 200, 8, (value) => `${value} kWh`),
		tooltip: {
			...cartesian.tooltip,
			y: { formatter: (value) => `${value} kWh` },
		},
	};
	return (
		<Panel
			title="Energy Consumption Trend"
			subtitle="Daily energy consumption with previous period comparison"
			icon={BarChartRounded}
			action={
				<ToggleButtonGroup
					exclusive
					size="small"
					value={period}
					onChange={(_, value) => {
						if (value !== null) setPeriod(value);
					}}
					aria-label="Emphasize comparison period"
					sx={{
						ml: 'auto',
						alignSelf: 'center',
						'& .MuiToggleButton-root': {
							color: 'text.secondary',
							fontSize: 9,
							px: 0.75,
							py: 0.5,
							textTransform: 'none',
							'&.Mui-selected': { color: 'text.primary' },
						},
					}}
				>
					{['This Period', 'Previous Period'].map((label) => (
						<ToggleButton key={label} value={label}>
							{label}
						</ToggleButton>
					))}
				</ToggleButtonGroup>
			}
		>
			<div
				role="img"
				aria-label="Daily energy trend from 02 Dec to 08 Dec. This period totals 938.5 kWh and previous period totals 875.6 kWh."
			>
				<Chart
					height={186}
					type="line"
					options={options}
					series={[
						{ name: 'This Period', type: 'area', data: energy },
						{ name: 'Previous Period', type: 'line', data: previousEnergy },
					]}
				/>
			</div>
			<Legend
				items={[
					['This Period (Total: 938.5 kWh)', orange],
					['Previous Period (Total: 875.6 kWh)', comparison, 'dashed'],
				]}
			/>
		</Panel>
	);
};

const getSourceOptions = (palette) => ({
	...getChartDefaults(palette),
	labels: sources.map(({ name }) => name),
	colors: sources.map(({ tone }) => palette.energyAnalytics[tone]),
	stroke: { width: 1, colors: [palette.background.paper] },
	dataLabels: {
		enabled: true,
		formatter: (value) => `${value.toFixed(1)}%`,
		style: {
			colors: [palette.background.paper],
			fontSize: '10px',
			fontWeight: 600,
		},
		background: {
			enabled: true,
			foreColor: palette.text.primary,
			borderWidth: 0,
		},
		dropShadow: { enabled: false },
	},
	plotOptions: {
		pie: {
			expandOnClick: false,
			donut: { size: '69%' },
			dataLabels: { minAngleToShowLabel: 10 },
		},
	},
	tooltip: { enabled: false },
});

const EnergySources = () => {
	const { palette } = useTheme();
	return (
		<Panel title="Energy Source Analysis" icon={EqualizerRounded}>
			<Box
				sx={{
					flex: 1,
					display: 'grid',
					gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1fr)',
					alignItems: 'center',
					gap: 1,
				}}
			>
				<Box
					sx={{
						position: 'relative',
						width: '100%',
						maxWidth: 182,
						aspectRatio: 1,
						mx: 'auto',
					}}
					role="img"
					aria-label="Main 85.8 percent, Green 14.2 percent, Backup 0 percent"
				>
					<Chart
						type="donut"
						height="100%"
						options={getSourceOptions(palette)}
						series={sources.map(({ value }) => value)}
					/>
					<Box
						sx={{
							position: 'absolute',
							inset: 0,
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							justifyContent: 'center',
							pointerEvents: 'none',
							fontSize: 10,
						}}
					>
						<Box
							component="strong"
							sx={{ fontSize: 'clamp(13px, 1.35cqw, 23px)', lineHeight: 1.1 }}
						>
							805.13
						</Box>
						<b>kWh</b>
						<Box component="span" sx={{ mt: 0.25, color: 'text.secondary' }}>
							Total Supply
						</Box>
					</Box>
				</Box>
				<Box component="ul" sx={{ ...listSx, display: 'grid', gap: 1 }}>
					{sources.map(({ name, value, share, tone }) => (
						<Box
							component="li"
							key={name}
							sx={{
								display: 'grid',
								alignItems: 'baseline',
								gridTemplateColumns: '7px minmax(0, 1fr) auto',
								gap: 0.5,
								fontSize: 10,
								color: 'text.secondary',
							}}
						>
							<Box
								component="span"
								sx={{
									width: 7,
									height: 7,
									borderRadius: '50%',
									bgcolor: 'energyAnalytics.' + tone,
								}}
							/>
							<Box sx={{ display: 'grid' }}>
								<Box component="strong" sx={{ color: 'text.primary' }}>
									{name}
								</Box>
								<span>{value.toFixed(2)} kWh</span>
							</Box>
							<span>{share}</span>
						</Box>
					))}
				</Box>
			</Box>
		</Panel>
	);
};

const EnergyInsights = () => (
	<Panel title="Energy Insights" icon={LightbulbOutlined} tone="purple">
		<Box component="ul" sx={{ ...listSx, display: 'grid', gap: 1, mt: 1 }}>
			{insights.map(({ title, message, detail, tone }, index) => (
				<Box
					component="li"
					key={title}
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: 1,
						p: 1,
						borderRadius: 2,
						bgcolor: ({ palette }) =>
							alpha(palette.energyAnalytics[tone], 0.08),
					}}
				>
					<IconTile icon={insightIcons[index]} tone={tone} />
					<Box>
						<Box
							component="strong"
							sx={{
								fontSize: 11,
								color: tone === 'red' ? 'energyAnalytics.red' : 'text.primary',
							}}
						>
							{message}
						</Box>
						<Box component="p" sx={subtitleSx}>
							{detail}
						</Box>
					</Box>
				</Box>
			))}
		</Box>
	</Panel>
);

const EquipmentConsumption = () => (
	<Panel
		title="Equipment-wise Consumption"
		subtitle="Energy usage by major equipment (This Period)"
		icon={LayersOutlined}
	>
		<Box
			component="ul"
			sx={{
				...listSx,
				display: 'grid',
				gridTemplateColumns: 'max-content minmax(0, 1fr) max-content',
				gap: 0.75,
				mt: 1.75,
				fontSize: 10,
			}}
		>
			{equipment.map(({ name, value, share, tone }) => (
				<Box
					component="li"
					key={name}
					sx={{
						display: 'grid',
						gridColumn: '1 / -1',
						gridTemplateColumns: 'subgrid',
						alignItems: 'center',
					}}
				>
					<Box component="strong" sx={{ textAlign: 'right', fontWeight: 600 }}>
						{name}
					</Box>
					<Box
						aria-hidden="true"
						sx={({ palette }) => ({
							height: 14,
							display: 'flex',
							alignItems: 'center',
							backgroundImage:
								'repeating-linear-gradient(to right, ' +
								palette.divider +
								' 0 1px, transparent 1px calc(100% / 7))',
							borderRight: 1,
							borderColor: 'divider',
						})}
					>
						<Box
							component="span"
							sx={{
								height: 10,
								width: (value / 350) * 100 + '%',
								bgcolor: 'energyAnalytics.' + tone,
								borderRadius: '0 2px 2px 0',
							}}
						/>
					</Box>
					<Box component="span" sx={{ color: 'text.secondary' }}>
						{value} kWh ({share})
					</Box>
				</Box>
			))}
			<Box
				component="li"
				aria-hidden="true"
				sx={{ gridColumn: 2, color: 'text.secondary', textAlign: 'center' }}
			>
				<Box
					sx={{
						display: 'flex',
						justifyContent: 'space-between',
						borderTop: 1,
						borderColor: 'divider',
						pt: 0.5,
						fontSize: 9,
					}}
				>
					{[0, 50, 100, 150, 200, 250, 300, 350].map((value) => (
						<span key={value}>{value}</span>
					))}
				</Box>
				<Box component="p" sx={{ m: 0, mt: 0.5 }}>
					Consumption (kWh)
				</Box>
			</Box>
		</Box>
	</Panel>
);

const getDemandOptions = (palette) => ({
	...getCartesianOptions(palette),
	colors: [palette.energyAnalytics.blue],
	fill: fade,
	yaxis: axis(palette, 'Power Demand (kW)', 80, 8, (value) => `${value} kW`),
	annotations: {
		yaxis: [
			{
				y: 70,
				borderColor: palette.energyAnalytics.red,
				strokeDashArray: 4,
				label: {
					text: 'Threshold: 70 kW',
					position: 'right',
					offsetX: -4,
					offsetY: -4,
					borderColor: 'transparent',
					style: {
						background: palette.background.paper,
						color: palette.energyAnalytics.red,
						fontSize: '10px',
						fontWeight: 600,
					},
				},
			},
		],
		points: [
			{
				x: '07 Dec',
				y: 71,
				marker: {
					size: 4,
					fillColor: palette.energyAnalytics.orange,
					strokeColor: palette.background.paper,
					strokeWidth: 1,
				},
				label: {
					text: 'Peak: 71.0 kW',
					offsetX: -24,
					offsetY: 26,
					borderColor: palette.text.secondary,
					style: {
						background: palette.background.paper,
						color: palette.text.primary,
						fontSize: '10px',
						fontWeight: 700,
					},
				},
			},
		],
	},
});
const demandSeries = [{ name: 'Demand (kW)', data: demand }];

const getCostOptions = (palette) => ({
	...getCartesianOptions(palette),
	colors: [palette.energyAnalytics.green, palette.energyAnalytics.orange],
	stroke: { curve: 'straight', width: [0, 2] },
	fill: { opacity: 1 },
	markers: {
		size: [0, 3],
		colors: [palette.background.paper],
		strokeColors: palette.energyAnalytics.orange,
		strokeWidth: 1.5,
	},
	plotOptions: {
		bar: {
			columnWidth: '69%',
			borderRadius: 2,
			borderRadiusApplication: 'end',
		},
	},
	yaxis: [
		axis(palette, 'Cost (₹)', 1600, 8, (value) => number.format(value)),
		axis(palette, 'Energy (kWh)', 200, 8, (value) => value, true),
	],
	tooltip: {
		...getCartesianOptions(palette).tooltip,
		y: [
			{ formatter: (value) => `₹${number.format(value)}` },
			{ formatter: (value) => `${value} kWh` },
		],
	},
});
const costSeries = [
	{ name: 'Cost (₹)', type: 'bar', data: cost },
	{ name: 'Energy (kWh)', type: 'line', data: energy },
];

const panelGridSx = {
	display: 'grid',
	gap: 1.25,
	gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
	'@container (max-width: 1080px)': {
		gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
	},
	'@container (max-width: 570px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
};

const EnergyAnalyticsDashboard = () => {
	const { palette } = useTheme();
	const { blue, green, orange, red } = palette.energyAnalytics;
	return (
		<Box
			sx={{
				height: '100%',
				overflow: 'auto',
				containerType: 'inline-size',
				borderRadius: 3,
				bgcolor: 'background.default',
			}}
		>
			<Box
				sx={{
					display: 'grid',
					gap: 1.5,
					p: 1.25,
					color: 'text.primary',
					fontSize: 13,
					lineHeight: 1.3,
				}}
			>
				<Card
					component="header"
					variant="outlined"
					sx={{
						...cardSx,
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
						flexWrap: 'wrap',
						gap: 1.5,
						p: 1.5,
					}}
				>
					<Box
						component="h1"
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: 1.25,
							m: 0,
							fontSize: 23,
							lineHeight: 1.15,
						}}
					>
						<IconTile icon={MonitorHeartRounded} tone="primary" />
						Energy Analytics
					</Box>
					<Box
						sx={{
							display: 'flex',
							flexWrap: 'wrap',
							alignItems: 'center',
							gap: 1,
						}}
					>
						<Filter
							icon={ApartmentOutlined}
							label="Branch"
							value="Main Plant"
						/>
						<Filter icon={MemoryOutlined} label="Device" value="All Devices" />
						<Filter
							icon={CalendarTodayOutlined}
							label="Date Range"
							value={dates}
						/>
						<Button
							variant="outlined"
							size="small"
							startIcon={<DownloadRounded />}
							onClick={exportCsv}
						>
							Export
						</Button>
					</Box>
				</Card>
				<Grid
					component="section"
					aria-label="Key metrics"
					sx={{
						display: 'grid',
						gap: 1.25,
						gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
						'@container (max-width: 900px)': {
							gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
						},
						'@container (max-width: 570px)': {
							gridTemplateColumns: 'minmax(0, 1fr)',
						},
					}}
				>
					{kpis.map((kpi, index) => (
						<KpiCard key={kpi.title} kpi={kpi} icon={icons[index]} />
					))}
				</Grid>
				<Box
					sx={{
						...panelGridSx,
						gridTemplateColumns:
							'minmax(0, 1.82fr) minmax(0, 1.04fr) minmax(0, 1fr)',
						'@container (max-width: 1080px)': {
							gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
							'& > :first-of-type': { gridColumn: '1 / -1' },
						},
						'@container (max-width: 570px)': {
							gridTemplateColumns: 'minmax(0, 1fr)',
						},
					}}
				>
					<EnergyTrend />
					<EnergySources />
					<EnergyInsights />
				</Box>
				<Box sx={panelGridSx}>
					<EquipmentConsumption />
					<Panel
						title="Demand Analysis"
						subtitle="Power demand with threshold analysis"
						icon={SpeedRounded}
						tone="purple"
					>
						<div
							role="img"
							aria-label="Daily power demand against a 70 kW threshold. Peak demand was 71.0 kW on 07 Dec."
						>
							<Chart
								type="area"
								height={164}
								options={getDemandOptions(palette)}
								series={demandSeries}
							/>
						</div>
						<Legend
							items={[
								['Demand (kW)', blue],
								['Threshold (70 kW)', red, 'dashed'],
							]}
						/>
					</Panel>
					<Panel
						title="Cost Analysis"
						subtitle="Daily energy cost and unit consumption"
						icon={StorageRounded}
						tone="green"
					>
						<div
							role="img"
							aria-label="Daily energy cost in rupees shown as green bars, with energy consumption in kWh shown as an orange line."
						>
							<Chart
								type="line"
								height={164}
								options={getCostOptions(palette)}
								series={costSeries}
							/>
						</div>
						<Legend
							items={[
								['Cost (₹)', green, 'bar'],
								['Energy (kWh)', orange, 'marker'],
							]}
						/>
					</Panel>
				</Box>
			</Box>
		</Box>
	);
};

export default EnergyAnalyticsDashboard;
