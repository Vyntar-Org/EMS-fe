export const days = [
	'02 Dec',
	'03 Dec',
	'04 Dec',
	'05 Dec',
	'06 Dec',
	'07 Dec',
	'08 Dec',
];
export const dates = '02 Dec 2026 – 08 Dec 2026';
export const energy = [109.2, 166.3, 118.4, 145.1, 126.2, 151.8, 121.5];
export const previousEnergy = [99.8, 147.2, 113.1, 128.7, 118.5, 143.2, 125.1];
export const demand = [59, 69, 53, 60, 54, 71, 58];
export const cost = [1140.2, 1355.4, 1220.6, 876.5, 1104.8, 1413.7, 1335.3];

export const kpis = [
	{
		title: 'Total Energy',
		value: '938.5',
		unit: 'kWh',
		tone: 'yellow',
		change: '▲ +6.9%',
		comparison: 'vs. previous 7 days',
		spark: [4, 14, 10, 19, 14, 27, 24, 32],
	},
	{
		title: 'Total Cost',
		value: '₹8,446.5',
		tone: 'blue',
		change: '▲ +7.2%',
		comparison: 'vs. previous 7 days',
		spark: [5, 16, 12, 23, 18, 29, 26, 34],
	},
	{
		title: 'Peak Demand',
		value: '71.0',
		unit: 'kW',
		tone: 'purple',
		changeTone: 'negative',
		change: '▲ +4.1%',
		comparison: 'vs. previous peak',
		spark: [3, 13, 9, 20, 16, 25, 23, 34],
	},
	{
		title: 'Carbon Emissions',
		value: '684.36',
		unit: 'kg CO₂',
		tone: 'green',
		change: '▼ −5.9%',
		comparison: 'vs. previous 7 days',
		spark: [9, 18, 14, 23, 17, 29, 25, 34],
	},
	{
		title: 'Load Balance',
		value: '84.3%',
		tone: 'red',
		changeTone: 'negative',
		change: '▲ +3.6 pp',
		comparison: 'vs. target (≤ 80%)',
		badge: 'Critical',
		spark: [9, 15, 11, 22, 16, 24, 21, 28],
	},
];

export const sources = [
	{ name: 'Main', value: 805.13, share: '85.8%', color: '#2584ed' },
	{ name: 'Backup', value: 0, share: '0.0%', color: '#f3a12c' },
	{ name: 'Green', value: 133.23, share: '14.2%', color: '#28af74' },
];

export const equipment = [
	{ name: 'EB Incomer', value: 328.4, share: '35.0%', color: '#2484ed' },
	{ name: 'HVAC', value: 182.6, share: '19.5%', color: '#40b481' },
	{ name: 'Compressors', value: 136.8, share: '14.6%', color: '#f3a038' },
	{ name: 'Lighting', value: 98.7, share: '10.5%', color: '#9b77ed' },
	{ name: 'Production', value: 92.1, share: '9.8%', color: '#70a5ea' },
	{ name: 'Others', value: 99.9, share: '10.6%', color: '#a8b7ca' },
];

export const insights = [
	{
		title: 'Green Energy Share',
		message: 'Green energy share is 14.2%.',
		detail: '↑ 4.2 pp from previous period',
		tone: 'green',
	},
	{
		title: 'Energy Consumption',
		message: 'Energy consumption increased by 6.9%.',
		detail: '938.5 kWh vs. 875.6 kWh (previous period)',
		tone: 'yellow',
	},
	{
		title: 'Load Balance',
		message: 'Load balance is Critical at 84.3%.',
		detail: 'Above recommended threshold of 80%',
		tone: 'red',
	},
];
