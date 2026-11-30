export const STP_REPORTS_TAB_OPTIONS = [
	{
		label: 'Day-Wise Consumption',
		tab: 'STP_REPORTS_DATE_WISE_CONSUMPTION_DATA',
	},
	{
		label: 'Month-Wise Consumption',
		tab: 'STP_REPORTS_MONTH_WISE_CONSUMPTION_DATA',
	},
	{
		label: 'Daily Meter Reading',
		tab: 'STP_REPORTS_DATE_WISE_READING_DATA',
	},
];

export const STP_REPORTS_ALLOW_MONTH = [
	'STP_REPORTS_DATE_WISE_CONSUMPTION_DATA',
	'STP_REPORTS_DATE_WISE_READING_DATA',
];

export const STP_REPORTS_API_DATA_KEY_CONFIG = {
	STP_REPORTS_DATE_WISE_CONSUMPTION_DATA: {
		dateKey: 'date',
		valueKey: 'value',
		machineUnitKeys: [
			'daily_consumption',
			'today_consumption',
			'consumption',
			'value',
		],
	},
	STP_REPORTS_MONTH_WISE_CONSUMPTION_DATA: {
		dateKey: 'month',
		valueKey: 'value',
		machineUnitKeys: [
			'monthly_consumption',
			'mtd_consumption',
			'consumption',
			'value',
		],
	},
	STP_REPORTS_DATE_WISE_READING_DATA: {
		dateKey: 'date',
		valueKey: 'value',
		machineUnitKeys: [
			'daily_meter_reading',
			'meter_reading',
			'totalizer',
			'value',
		],
	},
};

