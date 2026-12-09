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

import './EnergyAnalyticsDashboard.css';

const blue = '#2584ed';
const orange = '#d77d20';
const green = '#40b481';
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
const axisStyle = { colors: '#52617a', fontSize: '10px' };
const chartDefaults = {
	chart: {
		toolbar: { show: false },
		animations: { enabled: false },
		fontFamily: 'inherit',
		foreColor: '#52617a',
		zoom: { enabled: false },
	},
	dataLabels: { enabled: false },
	legend: { show: false },
};
const cartesian = {
	...chartDefaults,
	grid: {
		borderColor: '#e9eef6',
		strokeDashArray: 2,
		padding: { left: 5, right: 8 },
	},
	xaxis: {
		categories: days,
		labels: { style: axisStyle, trim: false },
		axisTicks: { show: false },
		axisBorder: { color: '#dce5f1' },
		tooltip: { enabled: false },
	},
	tooltip: { theme: 'light', shared: true, intersect: false },
	stroke: { curve: 'smooth', width: 2 },
};
const fade = {
	type: 'gradient',
	gradient: {
		shadeIntensity: 0,
		opacityFrom: 0.26,
		opacityTo: 0.025,
		stops: [0, 100],
	},
};

function axis(title, max, tickAmount, format, opposite = false) {
	return {
		min: 0,
		max,
		tickAmount,
		opposite,
		title: { text: title, style: { fontSize: '10px', fontWeight: 500 } },
		labels: { style: axisStyle, formatter: format },
	};
}

function IconTile({ icon: Icon, tone }) {
	return (
		<span className="ea-icon" data-tone={tone} aria-hidden="true">
			<Icon />
		</span>
	);
}

function Filter({ icon: Icon, label, value }) {
	return (
		<label className="ea-filter">
			<Icon aria-hidden="true" />
			<span>
				<span className="ea-filter-label">{label}</span>
				<select aria-label={label} defaultValue={value}>
					<option>{value}</option>
				</select>
			</span>
		</label>
	);
}

function exportCsv() {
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
}

function KpiCard({ kpi, icon }) {
	return (
		<article className="ea-card ea-kpi" data-tone={kpi.tone}>
			<h2>
				<IconTile icon={icon} tone={kpi.tone} />
				{kpi.title}
			</h2>
			<div className="ea-kpi-metric">
				<div>
					{kpi.value}
					{kpi.unit && <small> {kpi.unit}</small>}
				</div>
				<div className="ea-spark" aria-hidden="true">
					<Chart
						type="area"
						height={32}
						options={{
							...chartDefaults,
							chart: { ...chartDefaults.chart, sparkline: { enabled: true } },
							colors: [
								{
									yellow: '#e7af23',
									blue,
									purple: '#9870d4',
									green,
									red: '#d46d76',
								}[kpi.tone],
							],
							stroke: { width: 1.6, curve: 'smooth' },
							fill: fade,
							tooltip: { enabled: false },
						}}
						series={[{ data: kpi.spark }]}
					/>
				</div>
				{kpi.badge && (
					<span className="ea-badge">
						<ErrorRounded />
						{kpi.badge}
					</span>
				)}
			</div>
			<p className="ea-kpi-comparison">
				<strong data-change={kpi.changeTone}>{kpi.change}</strong>{' '}
				{kpi.comparison}
			</p>
		</article>
	);
}

function Panel({ title, subtitle, icon, tone = 'blue', action, children }) {
	return (
		<section className="ea-card ea-panel" aria-label={title}>
			<header className="ea-panel-header">
				<IconTile icon={icon} tone={tone} />
				<div>
					<h2>{title}</h2>
					{subtitle && <p>{subtitle}</p>}
				</div>
				{action}
			</header>
			{children}
		</section>
	);
}

function Legend({ items }) {
	return (
		<ul className="ea-legend">
			{items.map(([label, color, style]) => (
				<li key={label}>
					<span data-style={style} style={{ '--series-color': color }} />
					{label}
				</li>
			))}
		</ul>
	);
}

function EnergyTrend() {
	const [period, setPeriod] = useState('This Period');
	const thisPeriod = period === 'This Period';
	const options = {
		...cartesian,
		colors: [orange, '#6390bf'],
		stroke: {
			...cartesian.stroke,
			width: thisPeriod ? [2, 1.4] : [1.4, 2],
			dashArray: [0, 4],
		},
		fill: { ...fade, type: ['gradient', 'solid'], opacity: 1 },
		yaxis: axis('Energy (kWh)', 200, 8, (value) => `${value} kWh`),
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
				<div
					className="ea-period"
					role="group"
					aria-label="Emphasize comparison period"
				>
					{['This Period', 'Previous Period'].map((label) => (
						<button
							key={label}
							type="button"
							aria-pressed={period === label}
							onClick={() => setPeriod(label)}
						>
							{label}
						</button>
					))}
				</div>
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
					['Previous Period (Total: 875.6 kWh)', '#6390bf', 'dashed'],
				]}
			/>
		</Panel>
	);
}

const sourceOptions = {
	...chartDefaults,
	labels: sources.map(({ name }) => name),
	colors: sources.map(({ color }) => color),
	stroke: { width: 1, colors: ['#fff'] },
	dataLabels: {
		enabled: true,
		formatter: (value) => `${value.toFixed(1)}%`,
		style: { fontSize: '10px', fontWeight: 600 },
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
};

function EnergySources() {
	return (
		<Panel title="Energy Source Analysis" icon={EqualizerRounded}>
			<div className="ea-source-body">
				<div
					className="ea-donut"
					role="img"
					aria-label="Main 85.8 percent, Green 14.2 percent, Backup 0 percent"
				>
					<Chart
						type="donut"
						height="100%"
						options={sourceOptions}
						series={sources.map(({ value }) => value)}
					/>
					<div className="ea-donut-center">
						<strong>805.13</strong>
						<b>kWh</b>
						<span>Total Supply</span>
					</div>
				</div>
				<ul className="ea-source-list">
					{sources.map(({ name, value, share, color }) => (
						<li key={name}>
							<span
								className="ea-source-dot"
								style={{ backgroundColor: color }}
							/>
							<div>
								<strong>{name}</strong>
								<span>{value.toFixed(2)} kWh</span>
							</div>
							<span>{share}</span>
						</li>
					))}
				</ul>
			</div>
		</Panel>
	);
}

function EnergyInsights() {
	return (
		<Panel title="Energy Insights" icon={LightbulbOutlined} tone="purple">
			<ul className="ea-insights">
				{insights.map(({ title, message, detail, tone }, index) => (
					<li key={title} data-tone={tone}>
						<IconTile icon={insightIcons[index]} tone={tone} />
						<div>
							<strong>{message}</strong>
							<p>{detail}</p>
						</div>
					</li>
				))}
			</ul>
		</Panel>
	);
}

function EquipmentConsumption() {
	return (
		<Panel
			title="Equipment-wise Consumption"
			subtitle="Energy usage by major equipment (This Period)"
			icon={LayersOutlined}
		>
			<ul className="ea-equipment">
				{equipment.map(({ name, value, share, color }) => (
					<li key={name}>
						<strong>{name}</strong>
						<div className="ea-bar-track" aria-hidden="true">
							<span
								style={{
									width: `${(value / 350) * 100}%`,
									backgroundColor: color,
								}}
							/>
						</div>
						<span>
							{value} kWh ({share})
						</span>
					</li>
				))}
				<li className="ea-equipment-axis" aria-hidden="true">
					<div>
						{[0, 50, 100, 150, 200, 250, 300, 350].map((value) => (
							<span key={value}>{value}</span>
						))}
					</div>
					<p>Consumption (kWh)</p>
				</li>
			</ul>
		</Panel>
	);
}

const demandOptions = {
	...cartesian,
	colors: [blue],
	fill: fade,
	yaxis: axis('Power Demand (kW)', 80, 8, (value) => `${value} kW`),
	annotations: {
		yaxis: [
			{
				y: 70,
				borderColor: '#d46d76',
				strokeDashArray: 4,
				label: {
					text: 'Threshold: 70 kW',
					position: 'right',
					offsetX: -4,
					offsetY: -4,
					borderColor: 'transparent',
					style: {
						background: '#fff1f2',
						color: '#a82130',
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
					fillColor: '#f2a640',
					strokeColor: '#fff',
					strokeWidth: 1,
				},
				label: {
					text: 'Peak: 71.0 kW',
					offsetX: -24,
					offsetY: 26,
					borderColor: '#e3eaf3',
					style: { color: '#152540', fontSize: '10px', fontWeight: 700 },
				},
			},
		],
	},
};
const demandSeries = [{ name: 'Demand (kW)', data: demand }];

const costOptions = {
	...cartesian,
	colors: [green, orange],
	stroke: { curve: 'straight', width: [0, 2] },
	fill: { opacity: 1 },
	markers: {
		size: [0, 3],
		colors: ['#fff'],
		strokeColors: orange,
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
		axis('Cost (₹)', 1600, 8, (value) => number.format(value)),
		axis('Energy (kWh)', 200, 8, (value) => value, true),
	],
	tooltip: {
		...cartesian.tooltip,
		y: [
			{ formatter: (value) => `₹${number.format(value)}` },
			{ formatter: (value) => `${value} kWh` },
		],
	},
};
const costSeries = [
	{ name: 'Cost (₹)', type: 'bar', data: cost },
	{ name: 'Energy (kWh)', type: 'line', data: energy },
];

export default function EnergyAnalyticsDashboard() {
	return (
		<div className="ea-scroll">
			<div className="energy-analytics">
				<header className="ea-card ea-header">
					<h1>
						<IconTile icon={MonitorHeartRounded} tone="primary" />
						Energy Analytics
					</h1>
					<div className="ea-controls">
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
						<button className="ea-export" type="button" onClick={exportCsv}>
							<DownloadRounded />
							Export
						</button>
					</div>
				</header>
				<section className="ea-kpis" aria-label="Key metrics">
					{kpis.map((kpi, index) => (
						<KpiCard key={kpi.title} kpi={kpi} icon={icons[index]} />
					))}
				</section>
				<div className="ea-primary-grid">
					<EnergyTrend />
					<EnergySources />
					<EnergyInsights />
				</div>
				<div className="ea-secondary-grid">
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
								options={demandOptions}
								series={demandSeries}
							/>
						</div>
						<Legend
							items={[
								['Demand (kW)', blue],
								['Threshold (70 kW)', '#d46d76', 'dashed'],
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
								options={costOptions}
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
				</div>
			</div>
		</div>
	);
}
